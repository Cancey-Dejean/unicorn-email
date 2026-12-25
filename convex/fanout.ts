import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import { internalAction, internalMutation } from './_generated/server';
import { erasedFrom, insertDelivery } from './deliveries';
import { audienceOf } from './lib/topicCounts';
import { countOpens, openTest, settleTest, startWaiting } from './lib/subjectTests';
import { testGroup } from './lib/subjects';
import { wants } from './lib/topics';

// The fan-out of a campaign (issues 48, 49 and 51). Each batch is one mutation over the next page
// of the publisher's active subscriptions: it delivers to each, saves the cursor and schedules
// the next. A batch is a transaction, so one that fails delivers nothing and leaves the cursor
// where it was; `run` catches that and tries again with backoff, and after `maxAttempts` the
// campaign is failed, to be resumed by Try again. Every step is safe to repeat: `deliver` is at
// most once per subscriber (`by_campaign_subscriber`) and re-checks consent, so whoever
// unfollowed before their batch is skipped, and two runs of one job are serialized by the job
// document they both write. A cron restarts jobs whose chain of batches was lost.
//
// A send that tests two subjects (issue 79) goes round twice. The first round delivers only to
// those drawn for the test, then the job waits; `endTest` chooses a subject, and the second round
// delivers it to everyone who has nothing yet.

/**
 * Subscriptions per batch, well inside a mutation's read and write limits: each follower is two
 * reads (their subscription and whether they already have it) and one write. Raised from 200
 * after the 100,000-follower load test (issue 80, docs/load-testing.md).
 */
export const batchSize = 500;
/** Tries of one batch before the campaign is failed. */
export const maxAttempts = 5;
/** The wait before the next try after `attempts` failed ones: 1 s, 2 s, 4 s, 8 s, at most 1 min. */
export const retryDelay = (attempts: number) => Math.min(1000 * 2 ** (attempts - 1), 60_000);
/** A running job with nothing for this long has lost its chain; the watchdog restarts it. */
export const stalledAfter = 10 * 60_000;

/** Runs the job's next batch; if it fails, records that and schedules the retry. */
export const run = internalAction({
	args: { jobId: v.id('deliveryJobs') },
	returns: v.null(),
	handler: async (ctx, { jobId }) => {
		try {
			await ctx.runMutation(internal.fanout.batch, { jobId });
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			await ctx.runMutation(internal.fanout.recordFailure, {
				jobId,
				error: message.slice(0, 500)
			});
		}
		return null;
	}
});

export const batch = internalMutation({
	args: { jobId: v.id('deliveryJobs') },
	returns: v.null(),
	handler: async (ctx, { jobId }) => {
		const job = await ctx.db.get(jobId);
		if (job === null || job.status !== 'running') return null;
		const campaign = (await ctx.db.get(job.campaignId))!;
		// Checked at each batch, so a campaign that stops going out stops here.
		if (campaign.status !== 'publishing') return null;
		// A publisher suspended mid fan-out sends nothing more: the campaign is paused, to be
		// resumed if the publisher is reinstated.
		const publisher = (await ctx.db.get(campaign.publisherId))!;
		if (publisher.status !== 'approved') {
			await ctx.db.patch(campaign._id, { status: 'paused' });
			await ctx.db.patch(jobId, { status: 'paused', updatedAt: Date.now() });
			return null;
		}
		const test = openTest(campaign);
		// The test's copies are out and its opens are being counted: nothing to deliver yet.
		if (test?.endsAt !== undefined) return null;
		if (test) await countOpens(ctx, campaign, test);

		const page = await ctx.db
			.query('subscriptions')
			.withIndex('by_publisher_revoked', (q) =>
				q.eq('publisherId', campaign.publisherId).eq('revokedAt', undefined)
			)
			.paginate({ cursor: job.cursor, numItems: batchSize });

		// The same for every follower in the batch, so read once (issue 80).
		const revisions = await Promise.all(
			(test?.revisionIds ?? [campaign.revisionId]).map((id) => ctx.db.get(id))
		);
		// Anyone who already permanently deleted theirs isn't sent it again. Rare, so looked up for
		// each follower only when someone has.
		const anyErased =
			(await ctx.db
				.query('erasedDeliveries')
				.withIndex('by_campaign_subscriber', (q) => q.eq('campaignId', campaign._id))
				.first()) !== null;
		const delivered = revisions.map(() => 0);
		for (const subscription of page.page) {
			// They asked for only some topics, and it is about none of them (issue 79).
			if (!wants(subscription.topics, campaign.topics)) continue;
			// Which subject they test; not drawn, they wait for the one chosen (issue 79).
			const subject = test ? testGroup(campaign._id, subscription.subscriberId, test.share) : 0;
			if (subject === null) continue;
			const revision = revisions[subject];
			if (revision === null) throw new ConvexError({ code: 'NOT_FOUND' });
			// Already delivered: someone who unfollowed and followed again mid fan-out is listed
			// twice, and a resumed job may see a page again. Count them once. Each subscription
			// in the page is active as of this transaction, which is the consent check.
			const already = await ctx.db
				.query('inboxDeliveries')
				.withIndex('by_campaign_subscriber', (q) =>
					q.eq('campaignId', campaign._id).eq('subscriberId', subscription.subscriberId)
				)
				.unique();
			if (already !== null) continue;
			if (anyErased && (await erasedFrom(ctx, campaign._id, subscription.subscriberId))) continue;
			await insertDelivery(ctx, { campaign, revision, publisher, subscription });
			delivered[subject]++;
		}

		const now = Date.now();
		const tested = test && {
			...test,
			delivered: test.delivered.map((n, i) => n + delivered[i])
		};
		await ctx.db.patch(campaign._id, {
			delivered: campaign.delivered + delivered.reduce((sum, n) => sum + n, 0),
			...(tested ? { subjectTest: tested } : {}),
			...(page.isDone && !tested ? { status: 'published' as const, finishedAt: now } : {})
		});
		if (page.isDone && tested) await startWaiting(ctx, campaign, tested);
		await ctx.db.patch(jobId, {
			cursor: page.isDone && tested ? null : page.continueCursor,
			batches: job.batches + 1,
			attempts: 0,
			lastError: undefined,
			updatedAt: now,
			...(page.isDone ? { status: tested ? ('waiting' as const) : ('done' as const) } : {})
		});
		if (!page.isDone) await ctx.scheduler.runAfter(0, internal.fanout.run, { jobId });
		return null;
	}
});

/**
 * A subject test's time is up (issue 79): the subject opened more goes to the rest, or A when it's
 * too close to call. Does nothing once one was chosen, or while the send is paused or stopped;
 * Resume then ends an overdue test itself.
 */
export const endTest = internalMutation({
	args: { campaignId: v.id('campaigns') },
	returns: v.null(),
	handler: async (ctx, { campaignId }) => {
		const campaign = await ctx.db.get(campaignId);
		if (campaign === null || campaign.status !== 'publishing') return null;
		const test = openTest(campaign);
		if (test?.endsAt === undefined || test.endsAt > Date.now()) return null;
		await settleTest(ctx, campaign, test);
		return null;
	}
});

/**
 * A scheduled campaign's time has come (issue 51): its revision becomes the promotion's
 * current one, the audience is counted again, and the fan-out starts. A cancelled or
 * rescheduled start finds the campaign no longer due and does nothing. A publisher that isn't
 * approved by then sends nothing: the campaign fails, and Try again stays refused until it is.
 */
export const begin = internalMutation({
	args: { campaignId: v.id('campaigns') },
	returns: v.null(),
	handler: async (ctx, { campaignId }) => {
		const campaign = await ctx.db.get(campaignId);
		if (campaign === null || campaign.status !== 'scheduled') return null;
		const job = (await ctx.db
			.query('deliveryJobs')
			.withIndex('by_campaign', (q) => q.eq('campaignId', campaignId))
			.unique())!;
		const now = Date.now();
		const publisher = (await ctx.db.get(campaign.publisherId))!;
		if (publisher.status !== 'approved') {
			await ctx.db.patch(campaignId, { status: 'failed' });
			await ctx.db.patch(job._id, {
				status: 'failed',
				lastError: `Publisher is ${publisher.status}`,
				updatedAt: now
			});
			return null;
		}
		await ctx.db.patch(campaign.promotionId, { currentRevisionId: campaign.revisionId });
		await ctx.db.patch(campaignId, {
			status: 'publishing',
			startedAt: now,
			audience: await audienceOf(ctx, campaign.publisherId, campaign.topics),
			scheduledStart: undefined
		});
		await ctx.db.patch(job._id, { status: 'running', updatedAt: now });
		await ctx.scheduler.runAfter(0, internal.fanout.run, { jobId: job._id });
		return null;
	}
});

/** A batch failed: try again after a wait, or fail the campaign after the last try. */
export const recordFailure = internalMutation({
	args: { jobId: v.id('deliveryJobs'), error: v.string() },
	returns: v.null(),
	handler: async (ctx, { jobId, error }) => {
		const job = await ctx.db.get(jobId);
		if (job === null || job.status !== 'running') return null;
		const attempts = job.attempts + 1;
		console.error(`Fan-out batch failed (job ${jobId}, try ${attempts}): ${error}`);
		const now = Date.now();
		if (attempts >= maxAttempts) {
			await ctx.db.patch(jobId, { status: 'failed', attempts, lastError: error, updatedAt: now });
			await ctx.db.patch(job.campaignId, { status: 'failed' });
			return null;
		}
		await ctx.db.patch(jobId, { attempts, lastError: error, updatedAt: now });
		await ctx.scheduler.runAfter(retryDelay(attempts), internal.fanout.run, { jobId });
		return null;
	}
});

/**
 * Restarts running jobs that have done nothing for `stalledAfter`: a scheduled action runs at
 * most once, so one that dies before scheduling the next batch or the retry ends the chain.
 * Restarting a job that was only slow is harmless.
 */
export const resumeStalled = internalMutation({
	args: {},
	returns: v.number(),
	handler: async (ctx) => {
		const now = Date.now();
		const stalled = await ctx.db
			.query('deliveryJobs')
			.withIndex('by_status_updated', (q) =>
				q.eq('status', 'running').lt('updatedAt', now - stalledAfter)
			)
			.take(50);
		for (const job of stalled) {
			await ctx.db.patch(job._id, { updatedAt: now });
			await ctx.scheduler.runAfter(0, internal.fanout.run, { jobId: job._id });
		}
		return stalled.length;
	}
});
