// Series on the server (issue 79): which promotion is a series' next issue, and taking back its
// approval. Approving is an ordinary scheduled send for the issue's date, made by
// `campaigns.publish`, so nothing here decides whether something may go out.
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { turnOf } from './series';

type Ctx = QueryCtx | MutationCtx;

/** The promotion's latest campaign. */
export const latestSend = (ctx: Ctx, promotionId: Id<'promotions'>) =>
	ctx.db
		.query('campaigns')
		.withIndex('by_promotion', (q) => q.eq('promotionId', promotionId))
		.order('desc')
		.first();

/** The series this promotion is the next issue of; null for any other promotion. */
export async function seriesOfNext(ctx: Ctx, promotion: Doc<'promotions'>) {
	const series = promotion.seriesId ? await ctx.db.get(promotion.seriesId) : null;
	return series?.nextId === promotion._id ? series : null;
}

export const nextTurn = (series: Doc<'series'>) => turnOf(series, series.turn);

/** Whether the campaign is an approval that nothing has gone out on yet. */
export const isApproval = (campaign: Doc<'campaigns'> | null) =>
	campaign?.status === 'scheduled' || campaign?.status === 'review';

/** Calls off a campaign that hasn't started, or the rest of a paused one. */
export async function callOff(ctx: MutationCtx, campaign: Doc<'campaigns'>) {
	if (campaign.status === 'scheduled' && campaign.scheduledStart) {
		await ctx.scheduler.cancel(campaign.scheduledStart);
	}
	const now = Date.now();
	await ctx.db.patch(campaign._id, { status: 'canceled', finishedAt: now });
	const job = await ctx.db
		.query('deliveryJobs')
		.withIndex('by_campaign', (q) => q.eq('campaignId', campaign._id))
		.unique();
	if (job) await ctx.db.patch(job._id, { status: 'canceled', updatedAt: now });
}

/** Takes back the approval of a promotion that is a series' next issue, if it has one. */
export async function takeBack(ctx: MutationCtx, promotionId: Id<'promotions'>) {
	const promotion = await ctx.db.get(promotionId);
	if (promotion === null || (await seriesOfNext(ctx, promotion)) === null) return;
	const send = await latestSend(ctx, promotionId);
	if (send && isApproval(send)) await callOff(ctx, send);
}
