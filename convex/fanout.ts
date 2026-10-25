import { v } from 'convex/values';
import { internal } from './_generated/api';
import { internalMutation } from './_generated/server';
import { deliver } from './deliveries';

// The fan-out of a campaign (issue 48; hardened in 49). Each batch is one scheduled mutation
// over the next page of the publisher's active subscriptions: it delivers to each, saves the
// cursor and schedules the next. A batch is a transaction, so a batch that fails delivers
// nothing and leaves the cursor where it was; `deliver` itself is at most once per subscriber
// and re-checks consent, so whoever unfollowed before their batch is skipped.

/** Subscriptions per batch, well inside a mutation's read and write limits. */
export const batchSize = 200;

export const batch = internalMutation({
	args: { jobId: v.id('deliveryJobs') },
	returns: v.null(),
	handler: async (ctx, { jobId }) => {
		const job = await ctx.db.get(jobId);
		if (job === null || job.status === 'done') return null;
		const campaign = (await ctx.db.get(job.campaignId))!;

		const page = await ctx.db
			.query('subscriptions')
			.withIndex('by_publisher_revoked', (q) =>
				q.eq('publisherId', campaign.publisherId).eq('revokedAt', undefined)
			)
			.paginate({ cursor: job.cursor, numItems: batchSize });

		let delivered = 0;
		for (const { subscriberId } of page.page) {
			// Someone who unfollowed and followed again mid fan-out is listed twice; count them once.
			const already = await ctx.db
				.query('inboxDeliveries')
				.withIndex('by_campaign_subscriber', (q) =>
					q.eq('campaignId', campaign._id).eq('subscriberId', subscriberId)
				)
				.unique();
			if (already === null && (await deliver(ctx, { campaignId: campaign._id, subscriberId }))) {
				delivered++;
			}
		}

		await ctx.db.patch(campaign._id, {
			delivered: campaign.delivered + delivered,
			...(page.isDone ? { status: 'published' as const, finishedAt: Date.now() } : {})
		});
		await ctx.db.patch(jobId, {
			cursor: page.continueCursor,
			batches: job.batches + 1,
			...(page.isDone ? { status: 'done' as const } : {})
		});
		if (!page.isDone) await ctx.scheduler.runAfter(0, internal.fanout.batch, { jobId });
		return null;
	}
});
