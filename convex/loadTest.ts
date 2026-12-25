// The fan-out load test (issue 80, docs/load-testing.md). It makes a publisher, "Load test", with
// as many followers as asked, sends it a campaign through the real fan-out (`fanout.run`), and
// reports how long the fan-out took. Then it deletes everything it made.
//
// Internal functions only, run from the CLI (`scripts/load-test.ts`), and only on a deployment
// whose `LOAD_TEST` environment variable is `on`. Never set that on production.
import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import {
	internalMutation,
	internalQuery,
	type MutationCtx,
	type QueryCtx
} from './_generated/server';
import { followerCount, followersChanged } from './lib/followers';
import { change, forgetInbox, inboxChanged, noCounts, type FolderCounts } from './lib/inboxCounts';
import { searchUsers, soleUserWithEmail, userSearchText } from './lib/userSearch';
import { publishRevision, storeArtifact } from './promotions';

export const loadTestSlug = 'load-test';
/** Followers made per mutation: two documents each. */
export const seedBatch = 500;
/** Documents deleted per mutation when tearing down. */
export const tearDownBatch = 1000;
/** The largest audience it will make. */
export const maxFollowers = 250_000;

const followerId = (n: number) => `load-test-${n}`;
/** Followers have a name and email, so admin user search has 100,000 users to look through. */
export const followerName = (n: number) => `Load Follower ${n}`;
export const followerEmail = (n: number) => `load-test-${n}@example.invalid`;

function requireEnabled() {
	if (process.env.LOAD_TEST !== 'on') {
		throw new ConvexError({
			code: 'NOT_AVAILABLE',
			message: 'Set LOAD_TEST=on on this deployment first. Never on production.'
		});
	}
}

async function loadTestPublisher(ctx: QueryCtx | MutationCtx) {
	return await ctx.db
		.query('publishers')
		.withIndex('by_slug', (q) => q.eq('slug', loadTestSlug))
		.unique();
}

/** Makes the publisher and its owner, and starts making `followers` followers in batches. */
export const setUp = internalMutation({
	args: { followers: v.number() },
	returns: v.id('publishers'),
	handler: async (ctx, { followers }) => {
		requireEnabled();
		if (!Number.isInteger(followers) || followers < 1 || followers > maxFollowers) {
			throw new ConvexError({ code: 'INVALID', field: 'followers', max: maxFollowers });
		}
		if (await loadTestPublisher(ctx)) {
			throw new ConvexError({ code: 'CONFLICT', message: 'Tear down the last load test first.' });
		}
		const ownerId = await ctx.db.insert('users', {
			tokenIdentifier: 'load-test|owner',
			clerkId: 'load-test-owner'
		});
		const publisherId = await ctx.db.insert('publishers', {
			name: 'Load test',
			slug: loadTestSlug,
			status: 'approved',
			category: 'Other',
			description: 'Made by the fan-out load test (issue 80). Torn down after.',
			createdBy: ownerId,
			verifiedAt: Date.now()
		});
		await ctx.db.insert('promotions', {
			publisherId,
			title: 'Load test',
			createdBy: ownerId,
			status: 'active'
		});
		await ctx.scheduler.runAfter(0, internal.loadTest.seedFollowers, {
			publisherId,
			from: 0,
			total: followers
		});
		return publisherId;
	}
});

export const seedFollowers = internalMutation({
	args: { publisherId: v.id('publishers'), from: v.number(), total: v.number() },
	returns: v.null(),
	handler: async (ctx, { publisherId, from, total }) => {
		requireEnabled();
		const to = Math.min(from + seedBatch, total);
		const now = Date.now();
		for (let n = from; n < to; n++) {
			const name = followerName(n);
			const email = followerEmail(n);
			const subscriberId = await ctx.db.insert('users', {
				tokenIdentifier: `load-test|${n}`,
				clerkId: followerId(n),
				name,
				email,
				searchText: userSearchText(name, email)
			});
			await ctx.db.insert('subscriptions', {
				subscriberId,
				publisherId,
				consentedAt: now,
				source: 'seed'
			});
		}
		await followersChanged(ctx, publisherId, to - from);
		if (to < total) {
			await ctx.scheduler.runAfter(0, internal.loadTest.seedFollowers, {
				publisherId,
				from: to,
				total
			});
		}
		return null;
	}
});

/**
 * Sends a campaign to every follower through the real fan-out, as `campaigns.start` does for a
 * send that goes out now. Its duration is `finishedAt - startedAt`.
 */
export const start = internalMutation({
	args: {},
	returns: v.id('campaigns'),
	handler: async (ctx) => {
		requireEnabled();
		const publisher = await loadTestPublisher(ctx);
		if (publisher === null) throw new ConvexError({ code: 'NOT_FOUND' });
		const now = Date.now();
		const campaignId = await newCampaign(ctx, publisher, {
			status: 'publishing',
			audience: await followerCount(ctx, publisher._id),
			delivered: 0,
			startedAt: now
		});
		const jobId = await ctx.db.insert('deliveryJobs', {
			campaignId,
			status: 'running',
			cursor: null,
			batches: 0,
			attempts: 0,
			updatedAt: now
		});
		await ctx.scheduler.runAfter(0, internal.fanout.run, { jobId });
		return campaignId;
	}
});

/** A campaign of the load test's promotion, with a new revision to send. */
async function newCampaign(
	ctx: MutationCtx,
	publisher: Doc<'publishers'>,
	fields: Pick<Doc<'campaigns'>, 'status' | 'audience' | 'delivered' | 'startedAt' | 'finishedAt'>
) {
	const promotion = (await ctx.db
		.query('promotions')
		.withIndex('by_publisher', (q) => q.eq('publisherId', publisher._id))
		.first())!;
	const now = Date.now();
	const artifactId = await storeArtifact(ctx, {
		publisherId: publisher._id,
		html: `<h1>Load test</h1><p>Sent ${new Date(now).toISOString()}.</p>`,
		css: 'h1 { font-size: 24px; }'
	});
	const revisionId = await publishRevision(ctx, {
		promotionId: promotion._id,
		artifactId,
		title: 'Load test',
		preheader: '',
		publishedBy: publisher.createdBy
	});
	return await ctx.db.insert('campaigns', {
		publisherId: publisher._id,
		promotionId: promotion._id,
		revisionId,
		createdBy: publisher.createdBy,
		idempotencyKey: `load-test-${now}`,
		...fields
	});
}

// The inbox load test (docs/load-testing.md): one follower's inbox with as many deliveries as
// asked, for timing the inbox's own functions as that follower. Run `setUp` with one follower
// first. Every delivery belongs to one finished campaign, so `tearDown` deletes them with it.

/** Deliveries made per `seedInbox` mutation. */
export const inboxBatch = 1000;
/** The largest inbox it will make. */
export const maxInbox = 250_000;

/** The inbox's owner, follower 0. Its identity is `{ issuer: 'load-test', subject: '0' }`. */
async function inboxOwner(ctx: QueryCtx | MutationCtx) {
	return await ctx.db
		.query('users')
		.withIndex('by_clerk_id', (q) => q.eq('clerkId', followerId(0)))
		.unique();
}

/** Makes the campaign the deliveries come from, and starts making `deliveries` of them. */
export const setUpInbox = internalMutation({
	args: { deliveries: v.number() },
	returns: v.id('campaigns'),
	handler: async (ctx, { deliveries }) => {
		requireEnabled();
		if (!Number.isInteger(deliveries) || deliveries < 1 || deliveries > maxInbox) {
			throw new ConvexError({ code: 'INVALID', field: 'deliveries', max: maxInbox });
		}
		const publisher = await loadTestPublisher(ctx);
		const owner = await inboxOwner(ctx);
		if (publisher === null || owner === null) {
			throw new ConvexError({ code: 'NOT_FOUND', message: 'Run setUp with 1 follower first.' });
		}
		const now = Date.now();
		const campaignId = await newCampaign(ctx, publisher, {
			status: 'published',
			audience: deliveries,
			delivered: 0,
			startedAt: now,
			finishedAt: now
		});
		await ctx.scheduler.runAfter(0, internal.loadTest.seedInbox, {
			campaignId,
			from: 0,
			total: deliveries
		});
		return campaignId;
	}
});

/**
 * One batch of the inbox. Delivery n arrived n seconds after the first, so the newest is the
 * last made. Every 3rd is read, every 10th archived and every 50th a favorite.
 */
export const seedInbox = internalMutation({
	args: { campaignId: v.id('campaigns'), from: v.number(), total: v.number() },
	returns: v.null(),
	handler: async (ctx, { campaignId, from, total }) => {
		requireEnabled();
		const campaign = (await ctx.db.get(campaignId))!;
		const publisher = (await ctx.db.get(campaign.publisherId))!;
		const owner = (await inboxOwner(ctx))!;
		const to = Math.min(from + inboxBatch, total);
		let delta: FolderCounts = noCounts;
		for (let n = from; n < to; n++) {
			const title = `Load test ${n}`;
			const flags = {
				read: n % 3 === 0,
				favorite: n % 50 === 0,
				archived: n % 10 === 0,
				hidden: false
			};
			const d = change(null, flags);
			delta = {
				inbox: delta.inbox + d.inbox,
				unread: delta.unread + d.unread,
				favorites: delta.favorites + d.favorites,
				archive: delta.archive + d.archive,
				deleted: delta.deleted + d.deleted
			};
			await ctx.db.insert('inboxDeliveries', {
				subscriberId: owner._id,
				publisherId: publisher._id,
				campaignId,
				promotionId: campaign.promotionId,
				revisionId: campaign.revisionId,
				receivedAt: campaign.startedAt + n * 1000,
				title,
				preheader: '',
				publisherName: publisher.name,
				searchText: `${title} ${publisher.name}`,
				...flags
			});
		}
		await inboxChanged(ctx, owner._id, delta);
		await ctx.db.patch(campaignId, { delivered: to });
		if (to < total) {
			await ctx.scheduler.runAfter(0, internal.loadTest.seedInbox, { campaignId, from: to, total });
		}
		return null;
	}
});

/** Where the load test is: followers made so far, and the latest campaign's fan-out. */
export const report = internalQuery({
	args: {},
	returns: v.any(),
	handler: async (ctx) => {
		const publisher = await loadTestPublisher(ctx);
		if (publisher === null) return { publisher: null };
		const campaign = await ctx.db
			.query('campaigns')
			.withIndex('by_publisher', (q) => q.eq('publisherId', publisher._id))
			.order('desc')
			.first();
		const job =
			campaign &&
			(await ctx.db
				.query('deliveryJobs')
				.withIndex('by_campaign', (q) => q.eq('campaignId', campaign._id))
				.unique());
		const durationMs =
			campaign?.finishedAt !== undefined ? campaign.finishedAt - campaign.startedAt : null;
		return {
			followers: await followerCount(ctx, publisher._id),
			campaign: campaign && {
				status: campaign.status,
				audience: campaign.audience,
				delivered: campaign.delivered,
				startedAt: campaign.startedAt,
				finishedAt: campaign.finishedAt ?? null,
				durationMs,
				perSecond:
					durationMs && durationMs > 0
						? Math.round((campaign.delivered / durationMs) * 1000)
						: null,
				batches: job?.batches ?? null,
				attempts: job?.attempts ?? null,
				lastError: job?.lastError ?? null
			}
		};
	}
});

/** The load test publisher, for filtering the inbox by publisher. */
export const inboxPublisher = internalQuery({
	args: {},
	returns: v.object({ publisherId: v.union(v.id('publishers'), v.null()) }),
	handler: async (ctx) => ({ publisherId: (await loadTestPublisher(ctx))?._id ?? null })
});

/**
 * Admin user lookups over the load test's users (issue 80): `admin.users`' search, or first
 * admin set-up's lookup by email. The script times each call.
 */
export const adminLookup = internalQuery({
	args: { search: v.optional(v.string()), email: v.optional(v.string()) },
	returns: v.object({ found: v.number(), more: v.boolean(), first: v.union(v.string(), v.null()) }),
	handler: async (ctx, { search, email }) => {
		requireEnabled();
		if (email !== undefined) {
			const user = await soleUserWithEmail(ctx, email);
			return { found: user ? 1 : 0, more: false, first: user?.name ?? null };
		}
		const { users, more } = await searchUsers(ctx, search);
		return { found: users.length, more, first: users[0]?.name ?? null };
	}
});

async function deleteSome(
	ctx: MutationCtx,
	ids: Id<'inboxDeliveries' | 'deliveryJobs' | 'campaigns'>[]
) {
	for (const id of ids) await ctx.db.delete(id);
	return ids.length;
}

/**
 * Deletes everything the load test made, a batch at a time, scheduling itself until it's gone:
 * deliveries, campaigns and their jobs, followers and their subscriptions, revisions, artifacts,
 * the promotion, the count, the publisher and its owner.
 */
export const tearDown = internalMutation({
	args: {},
	returns: v.object({ deleted: v.number(), done: v.boolean() }),
	handler: async (ctx) => {
		requireEnabled();
		const publisher = await loadTestPublisher(ctx);
		if (publisher === null) return { deleted: 0, done: true };
		const publisherId = publisher._id;
		let deleted = 0;
		const room = () => tearDownBatch - deleted;

		const campaigns = await ctx.db
			.query('campaigns')
			.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
			.collect();
		for (const campaign of campaigns) {
			if (room() <= 0) break;
			const deliveries = await ctx.db
				.query('inboxDeliveries')
				.withIndex('by_campaign_subscriber', (q) => q.eq('campaignId', campaign._id))
				.take(room());
			deleted += await deleteSome(
				ctx,
				deliveries.map((d) => d._id)
			);
			if (deliveries.length === 0) {
				const jobs = await ctx.db
					.query('deliveryJobs')
					.withIndex('by_campaign', (q) => q.eq('campaignId', campaign._id))
					.collect();
				deleted += await deleteSome(ctx, [...jobs.map((j) => j._id), campaign._id]);
			}
		}

		if (room() > 0) {
			const subscriptions = await ctx.db
				.query('subscriptions')
				.withIndex('by_publisher_revoked', (q) => q.eq('publisherId', publisherId))
				.take(Math.floor(room() / 2));
			for (const subscription of subscriptions) {
				const user = await ctx.db.get(subscription.subscriberId);
				if (user?.clerkId.startsWith('load-test-')) {
					await forgetInbox(ctx, user._id);
					await ctx.db.delete(user._id);
				}
				await ctx.db.delete(subscription._id);
				deleted += 2;
			}
		}

		const done = deleted === 0;
		if (done) {
			// Nothing left that points at these, so the rest goes in one step.
			for (const promotion of await ctx.db
				.query('promotions')
				.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
				.collect()) {
				for (const revision of await ctx.db
					.query('publicationRevisions')
					.withIndex('by_promotion_number', (q) => q.eq('promotionId', promotion._id))
					.collect()) {
					await ctx.db.delete(revision._id);
				}
				await ctx.db.delete(promotion._id);
			}
			for (const artifact of await ctx.db
				.query('renderArtifacts')
				.withIndex('by_publisher_hash', (q) => q.eq('publisherId', publisherId))
				.collect()) {
				await ctx.db.delete(artifact._id);
			}
			for (const count of await ctx.db
				.query('followerCounts')
				.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
				.collect()) {
				await ctx.db.delete(count._id);
			}
			await ctx.db.delete(publisherId);
			await ctx.db.delete(publisher.createdBy);
		} else {
			await ctx.scheduler.runAfter(0, internal.loadTest.tearDown, {});
		}
		return { deleted, done };
	}
});
