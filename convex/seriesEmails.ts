'use node';

import { Resend } from '@convex-dev/resend';
import { render } from '@react-email/components';
import { v } from 'convex/values';
import { createElement } from 'react';
import { SeriesDraft, seriesDraftSubject } from '../emails/series-draft';
import { components, internal } from './_generated/api';
import { internalAction } from './_generated/server';

// "Your next issue is ready to edit" (issue 79), sent to one person on the team when a series
// makes a draft. Rendered and sent like the team invites, with the same `RESEND_API_KEY` and
// `SITE_URL`.

export const seriesSender = 'Unicorn Email <studio@unicornemail.com>';

const resend = new Resend(components.resend, {
	testMode: process.env.RESEND_TEST_MODE === 'true'
});

export const draftReady = internalAction({
	args: { seriesId: v.id('series'), templateId: v.id('templates') },
	returns: v.null(),
	handler: async (ctx, { seriesId, templateId }) => {
		const site = process.env.SITE_URL;
		if (!site) throw new Error('SITE_URL is not set, so the email has no link to send');
		const draft = await ctx.runQuery(internal.series.forEmail, { seriesId, templateId });
		if (draft === null) return null;
		const props = {
			publisherName: draft.publisherName,
			seriesName: draft.seriesName,
			when: new Intl.DateTimeFormat('en-US', {
				timeZone: draft.timeZone,
				weekday: 'long',
				month: 'long',
				day: 'numeric',
				hour: 'numeric',
				minute: '2-digit',
				timeZoneName: 'short'
			}).format(draft.at),
			editUrl: new URL(`/studio/templates/${templateId}`, site).toString()
		};
		const element = createElement(SeriesDraft, props);
		await resend.sendEmail(ctx, {
			from: seriesSender,
			to: draft.to,
			subject: seriesDraftSubject(props),
			html: await render(element),
			text: await render(element, { plainText: true }),
			// One email per draft, however often this runs.
			idempotencyKey: `series-draft:${templateId}`
		});
		return null;
	}
});
