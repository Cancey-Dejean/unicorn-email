'use node';

import { Resend } from '@convex-dev/resend';
import { render } from '@react-email/components';
import { createElement } from 'react';
import { v } from 'convex/values';
import { TeamInvite, teamInviteSubject } from '../emails/team-invite';
import { components, internal } from './_generated/api';
import { internalAction } from './_generated/server';
import { joinPath } from './lib/team';

// Team invite emails (issue 69), rendered with React Email (which needs Node) and queued
// through the Resend component, which batches, retries and sends each one once. Needs
// `RESEND_API_KEY`, and `SITE_URL` (the app's origin, e.g. https://unicornemail.com) for the
// link. Sent from invites@unicornemail.com, whose domain is verified in Resend; open and click
// tracking are off for that domain.

export const inviteSender = 'Unicorn Email <invites@unicornemail.com>';

const resend = new Resend(components.resend, {
	// Only Resend's test addresses, when a deployment asks for that.
	testMode: process.env.RESEND_TEST_MODE === 'true'
});

/** Email an invite, unless it was withdrawn, decided or emailed again since this was queued. */
export const sendInvite = internalAction({
	args: { inviteId: v.id('publisherInvites'), emailedAt: v.number() },
	returns: v.null(),
	handler: async (ctx, { inviteId, emailedAt }) => {
		const site = process.env.SITE_URL;
		if (!site) throw new Error('SITE_URL is not set, so the invite has no link to send');
		const invite = await ctx.runQuery(internal.team.forEmail, { inviteId, emailedAt });
		if (invite === null) return null;
		const props = {
			publisherName: invite.publisherName,
			inviterName: invite.inviterName,
			roleSentence: invite.roleSentence,
			joinUrl: new URL(joinPath(invite.token), site).toString()
		};
		const element = createElement(TeamInvite, props);
		await resend.sendEmail(ctx, {
			from: inviteSender,
			to: invite.to,
			subject: teamInviteSubject(props),
			html: await render(element),
			text: await render(element, { plainText: true }),
			// One email per sending, however often this runs.
			idempotencyKey: `team-invite:${inviteId}:${emailedAt}`
		});
		return null;
	}
});
