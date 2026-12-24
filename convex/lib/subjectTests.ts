import { internal } from '../_generated/api';
import type { Doc } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { winnerOf } from './subjects';

// A send's subject test on the server (issue 79). Its settings, copies delivered and result are on
// the campaign; opens are counted on the promotion's `promotionStats`, which every open already
// writes, so they never contend with the fan-out for the campaign.

const hour = 60 * 60_000;

type Test = NonNullable<Doc<'campaigns'>['subjectTest']>;

/** The campaign's test while no subject has been chosen for the rest. */
export const openTest = (campaign: Doc<'campaigns'>): Test | undefined =>
	campaign.subjectTest?.result === undefined ? campaign.subjectTest : undefined;

async function statsOf(ctx: QueryCtx | MutationCtx, campaign: Doc<'campaigns'>) {
	return await ctx.db
		.query('promotionStats')
		.withIndex('by_promotion', (q) => q.eq('promotionId', campaign.promotionId))
		.unique();
}

/** How many opened each subject so far, or, once one was chosen, by then. */
export async function opensOf(ctx: QueryCtx | MutationCtx, campaign: Doc<'campaigns'>) {
	const result = campaign.subjectTest?.result;
	if (result) return result.opened;
	const counting = (await statsOf(ctx, campaign))?.test;
	return counting?.campaignId === campaign._id ? counting.opened : [0, 0];
}

/** Starts counting the test's opens, before its first copy goes out. Safe to repeat. */
export async function countOpens(ctx: MutationCtx, campaign: Doc<'campaigns'>, test: Test) {
	const stats = await statsOf(ctx, campaign);
	if (stats?.test?.campaignId === campaign._id) return;
	const counting = { campaignId: campaign._id, revisionIds: test.revisionIds, opened: [0, 0] };
	if (stats) {
		await ctx.db.patch(stats._id, { test: counting });
		return;
	}
	await ctx.db.insert('promotionStats', {
		promotionId: campaign.promotionId,
		publisherId: campaign.publisherId,
		opened: 0,
		expanded: 0,
		favorited: 0,
		unfollowed: 0,
		test: counting
	});
}

/** The test's copies are all out: from now its opens have `hours` to come in. */
export async function startWaiting(ctx: MutationCtx, campaign: Doc<'campaigns'>, test: Test) {
	const endsAt = Date.now() + test.hours * hour;
	await ctx.db.patch(campaign._id, { subjectTest: { ...test, endsAt } });
	await ctx.scheduler.runAt(endsAt, internal.fanout.endTest, { campaignId: campaign._id });
}

/**
 * Chooses the subject for the rest, `picked` by the publisher or else the one opened more, makes
 * its revision the promotion's current one and sends the fan-out round again for everyone who
 * hasn't got it. The numbers are kept as they are now.
 */
export async function settleTest(
	ctx: MutationCtx,
	campaign: Doc<'campaigns'>,
	test: Test,
	picked?: 0 | 1
) {
	const now = Date.now();
	const opened = await opensOf(ctx, campaign);
	const { chosen, clear } = winnerOf(test.delivered, opened);
	const subject = picked ?? chosen;
	const revisionId = test.revisionIds[subject];
	await ctx.db.patch(campaign._id, {
		status: 'publishing',
		revisionId,
		subjectTest: {
			...test,
			result: {
				chosen: subject,
				how: picked !== undefined ? 'picked' : clear ? 'opened' : 'close',
				opened,
				at: now
			}
		}
	});
	await ctx.db.patch(campaign.promotionId, { currentRevisionId: revisionId });
	const stats = await statsOf(ctx, campaign);
	if (stats?.test?.campaignId === campaign._id) await ctx.db.patch(stats._id, { test: undefined });
	const job = (await ctx.db
		.query('deliveryJobs')
		.withIndex('by_campaign', (q) => q.eq('campaignId', campaign._id))
		.unique())!;
	await ctx.db.patch(job._id, { status: 'running', cursor: null, attempts: 0, updatedAt: now });
	await ctx.scheduler.runAfter(0, internal.fanout.run, { jobId: job._id });
}
