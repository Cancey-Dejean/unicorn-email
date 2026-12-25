'use node';

import { Resend } from '@convex-dev/resend';
import { render } from '@react-email/components';
import { createElement } from 'react';
import { v } from 'convex/values';
import { CaseOpened, caseOpenedSubject } from '../emails/case-opened';
import { components, internal } from './_generated/api';
import { internalAction } from './_generated/server';

// Tells a brand's owner, admins and moderators that readers reported one of its promotions (design
// 38): once, when the case opens. Reports that join it later send nothing. Rendered and queued as
// `teamEmails.ts` does, from the same verified domain, with no open or click tracking.

const sender = 'Unicorn Email <reports@unicornemail.com>';

const resend = new Resend(components.resend, {
	// Only Resend's test addresses, when a deployment asks for that.
	testMode: process.env.RESEND_TEST_MODE === 'true'
});

export const sendCaseOpened = internalAction({
	args: { caseId: v.id('reportCases') },
	returns: v.null(),
	handler: async (ctx, { caseId }) => {
		const site = process.env.SITE_URL;
		if (!site) throw new Error('SITE_URL is not set, so the email has no link to send');
		const opened = await ctx.runQuery(internal.moderation.forEmail, { caseId });
		if (opened === null) return null;
		const { to, ...about } = opened;
		const props = { ...about, moderatorUrl: new URL('/moderation#brand', site).toString() };
		const element = createElement(CaseOpened, props);
		const html = await render(element);
		const text = await render(element, { plainText: true });
		for (const { userId, email } of to) {
			await resend.sendEmail(ctx, {
				from: sender,
				to: email,
				subject: caseOpenedSubject(props),
				html,
				text,
				// One email per person and case, however often this runs.
				idempotencyKey: `case-opened:${caseId}:${userId}`
			});
		}
		return null;
	}
});
