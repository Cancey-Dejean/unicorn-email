'use node';

import { Resend } from '@convex-dev/resend';
import { render } from '@react-email/components';
import { v } from 'convex/values';
import { createElement } from 'react';
import { PlanLimitNear, planLimitNearSubject } from '../emails/plan-limit-near';
import { components, internal } from './_generated/api';
import { internalAction } from './_generated/server';
import { plans } from './lib/plans';
import { planId, planKind } from './schema';

// "Almost used up" (issue 78), sent to the owner when four fifths of a limit is used. Rendered and
// sent like the series emails, with the same `RESEND_API_KEY` and `SITE_URL`.

export const planSender = 'Unicorn Email <studio@unicornemail.com>';

const resend = new Resend(components.resend, {
	testMode: process.env.RESEND_TEST_MODE === 'true'
});

export const nearLimit = internalAction({
	args: {
		publisherId: v.id('publishers'),
		kind: planKind,
		plan: planId,
		used: v.number(),
		/** The month, for sends, or the limit it is about, so each is emailed once. */
		about: v.number()
	},
	returns: v.null(),
	handler: async (ctx, { publisherId, kind, plan, used, about }) => {
		const site = process.env.SITE_URL;
		if (!site) throw new Error('SITE_URL is not set, so the email has no link to send');
		const owner = await ctx.runQuery(internal.plans.forEmail, { publisherId });
		if (owner === null) return null;
		const props = {
			publisherName: owner.publisherName,
			planName: plans[plan].name,
			kind,
			used,
			limit: plans[plan].limits[kind],
			month: kind === 'sends' ? about : undefined,
			planUrl: new URL('/studio/plan', site).toString()
		};
		const element = createElement(PlanLimitNear, props);
		await resend.sendEmail(ctx, {
			from: planSender,
			to: owner.to,
			subject: planLimitNearSubject(props),
			html: await render(element),
			text: await render(element, { plainText: true }),
			idempotencyKey: `plan-near:${publisherId}:${kind}:${about}`
		});
		return null;
	}
});
