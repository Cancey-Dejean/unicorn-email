'use node';

import { Resend } from '@convex-dev/resend';
import { render } from '@react-email/components';
import { v } from 'convex/values';
import { createElement } from 'react';
import { sendNotification, setVapidDetails, WebPushError } from 'web-push';
import { Digest, digestSubjectFor } from '../emails/digest';
import { components, internal } from './_generated/api';
import { internalAction } from './_generated/server';
import { digestSender, notificationSettingsPath, unsubscribePath } from './lib/notifications';

// Sending notifications (issue 71). Browser notifications go through Web Push with the
// deployment's VAPID keys (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`); digests through the Resend
// component, like team invites, needing `RESEND_API_KEY` and `SITE_URL`. The unsubscribe link
// goes to this deployment's HTTP route (`CONVEX_SITE_URL`, set by Convex).

const resend = new Resend(components.resend, {
	testMode: process.env.RESEND_TEST_MODE === 'true'
});

/** A browser notification for one delivery, to each browser the subscriber allowed. */
export const push = internalAction({
	args: { deliveryId: v.id('inboxDeliveries') },
	returns: v.null(),
	handler: async (ctx, { deliveryId }) => {
		const publicKey = process.env.VAPID_PUBLIC_KEY;
		const privateKey = process.env.VAPID_PRIVATE_KEY;
		// Not set up on this deployment: nothing to send with.
		if (!publicKey || !privateKey) return null;
		const notice = await ctx.runQuery(internal.notifications.pushFor, { deliveryId });
		if (notice === null) return null;
		setVapidDetails('mailto:digest@unicornemail.com', publicKey, privateKey);
		const payload = JSON.stringify({
			title: notice.title,
			body: notice.body,
			path: notice.path,
			tag: notice.tag
		});
		for (const target of notice.targets) {
			try {
				await sendNotification(
					{ endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
					payload,
					// A notice that can't arrive within a day isn't worth showing.
					{ TTL: 24 * 60 * 60, urgency: 'normal' }
				);
			} catch (error) {
				// Gone or unsubscribed in the browser: forget it. Anything else is left to the next one.
				if (
					error instanceof WebPushError &&
					(error.statusCode === 404 || error.statusCode === 410)
				) {
					await ctx.runMutation(internal.notifications.dropPushSubscription, {
						endpoint: target.endpoint
					});
				}
			}
		}
		return null;
	}
});

/** One subscriber's digest, if anything arrived for it. */
export const sendDigest = internalAction({
	args: { userId: v.id('users'), since: v.number(), until: v.number() },
	returns: v.null(),
	handler: async (ctx, { userId, since, until }) => {
		const site = process.env.SITE_URL;
		const convexSite = process.env.CONVEX_SITE_URL;
		if (!site || !convexSite) throw new Error('SITE_URL or CONVEX_SITE_URL is not set');
		const digest = await ctx.runQuery(internal.notifications.digestFor, { userId, since, until });
		if (digest === null) return null;
		const when = new Intl.DateTimeFormat('en-US', {
			timeZone: digest.timeZone,
			weekday: 'short',
			hour: 'numeric',
			minute: '2-digit'
		});
		const unsubscribeUrl = new URL(unsubscribePath, convexSite);
		unsubscribeUrl.searchParams.set('token', digest.unsubscribeToken);
		const props = {
			frequency: digest.frequency,
			total: digest.total,
			items: digest.items.map((item) => ({
				publisherName: item.publisherName,
				title: item.title,
				when: when.format(item.receivedAt),
				url: new URL(item.path, site).toString()
			})),
			inboxUrl: new URL('/inbox', site).toString(),
			settingsUrl: new URL(notificationSettingsPath, site).toString(),
			unsubscribeUrl: unsubscribeUrl.toString()
		};
		const element = createElement(Digest, props);
		await resend.sendEmail(ctx, {
			from: digestSender,
			to: digest.to,
			subject: digestSubjectFor(props),
			html: await render(element),
			text: await render(element, { plainText: true }),
			headers: [
				{ name: 'List-Unsubscribe', value: `<${props.unsubscribeUrl}>` },
				{ name: 'List-Unsubscribe-Post', value: 'List-Unsubscribe=One-Click' }
			],
			idempotencyKey: `digest:${userId}:${until}`
		});
		return null;
	}
});
