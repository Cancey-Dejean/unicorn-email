// Made-up followers for trying topic sends and two-subject tests by hand, which need more people
// than the seed has (docs/production.md, "Test followers"). They belong to nobody: no Clerk
// account, addresses at example.invalid, and no notifications, so nothing is ever emailed.
//
// Internal functions only, run from the CLI, and only on a deployment whose `SITE_URL` is a local
// one, so never on production. `remove` deletes the followers and every copy they were sent.
import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { internalMutation, type MutationCtx, type QueryCtx } from './_generated/server';
import { followersChanged } from './lib/followers';
import { forgetInbox } from './lib/inboxCounts';
import { bump } from './lib/promotionStats';
import { openTest } from './lib/subjectTests';
import { topicChoiceChanged, topicsOf } from './lib/topicCounts';
import { userSearchText } from './lib/userSearch';
import { recordConsent } from './subscriptions';

/** Enough for a two-subject test, which needs 400. */
export const maxTestFollowers = 1000;
/** Followers made or removed per mutation. */
export const testFollowerBatch = 100;

const prefix = 'test-follower-';

function requireLocal() {
	const site = process.env.SITE_URL;
	if (!site || new URL(site).hostname !== 'localhost') {
		throw new ConvexError({ code: 'NOT_AVAILABLE', message: 'Only on a development deployment.' });
	}
}

async function publisherBySlug(ctx: QueryCtx | MutationCtx, slug: string) {
	const publisher = await ctx.db
		.query('publishers')
		.withIndex('by_slug', (q) => q.eq('slug', slug))
		.unique();
	if (publisher === null) throw new ConvexError({ code: 'NOT_FOUND' });
	return publisher;
}

/** Each publisher's test followers have their own IDs, so removing one's leaves another's. */
const idsOf = (slug: string) => `${prefix}${slug}:`;

/**
 * What the nth asks for: of every four, one gets everything, one the first topic, one the second
 * and one both. Everyone gets everything from a publisher without two topics.
 */
export function topicsFor(n: number, topics: Id<'topics'>[]) {
	const [first, second] = topics;
	if (first === undefined || second === undefined) return undefined;
	return [undefined, [first], [second], [first, second]][n % 4];
}

/** Adds followers until the publisher has `total` test followers. Safe to repeat. */
export const add = internalMutation({
	args: { slug: v.string(), total: v.number(), from: v.optional(v.number()) },
	returns: v.null(),
	handler: async (ctx, { slug, total, from = 0 }) => {
		requireLocal();
		if (!Number.isInteger(total) || total < 1 || total > maxTestFollowers) {
			throw new ConvexError({ code: 'INVALID', field: 'total', max: maxTestFollowers });
		}
		const publisher = await publisherBySlug(ctx, slug);
		const topics = (await topicsOf(ctx, publisher._id)).map((t) => t._id);
		const to = Math.min(from + testFollowerBatch, total);
		for (let n = from; n < to; n++) {
			const clerkId = `${idsOf(slug)}${n}`;
			const existing = await ctx.db
				.query('users')
				.withIndex('by_clerk_id', (q) => q.eq('clerkId', clerkId))
				.unique();
			if (existing) continue;
			const name = `Test Follower ${n + 1}`;
			const email = `test-follower-${n + 1}@example.invalid`;
			const subscriberId = await ctx.db.insert('users', {
				tokenIdentifier: clerkId,
				clerkId,
				name,
				email,
				searchText: userSearchText(name, email)
			});
			await recordConsent(ctx, {
				subscriberId,
				publisherId: publisher._id,
				source: 'seed',
				topics: topicsFor(n, topics)
			});
		}
		if (to < total) {
			await ctx.scheduler.runAfter(0, internal.testFollowers.add, { slug, total, from: to });
		}
		return null;
	}
});

/**
 * Opens copies in the publisher's running two-subject test, `a` and `b` percent of each subject's,
 * as test followers never read anything. Returns how many it opened of each.
 */
export const open = internalMutation({
	args: { slug: v.string(), a: v.number(), b: v.number() },
	returns: v.object({ a: v.number(), b: v.number() }),
	handler: async (ctx, { slug, a, b }) => {
		requireLocal();
		const publisher = await publisherBySlug(ctx, slug);
		const recent = await ctx.db
			.query('campaigns')
			.withIndex('by_publisher', (q) => q.eq('publisherId', publisher._id))
			.order('desc')
			.take(20);
		const campaign = recent.find((c) => c.status === 'publishing' && openTest(c));
		const test = campaign && openTest(campaign);
		if (!campaign || !test) throw new ConvexError({ code: 'NOT_FOUND', message: 'No test runs.' });
		const copies = await ctx.db
			.query('inboxDeliveries')
			.withIndex('by_campaign_subscriber', (q) => q.eq('campaignId', campaign._id))
			.take(maxTestFollowers);
		const opened = [0, 0];
		for (const [subject, percent] of [a, b].entries()) {
			const sent = copies.filter((c) => c.revisionId === test.revisionIds[subject]);
			for (const copy of sent.slice(0, Math.round((sent.length * percent) / 100))) {
				if (copy.openedAt !== undefined) continue;
				const user = await ctx.db.get(copy.subscriberId);
				if (!user?.clerkId.startsWith(idsOf(slug))) continue;
				await ctx.db.patch(copy._id, { openedAt: Date.now() });
				await bump(ctx, copy, 'opened', 1);
				opened[subject]++;
			}
		}
		return { a: opened[0], b: opened[1] };
	}
});

/** Deletes the publisher's test followers, their follows and every copy they were sent. */
export const remove = internalMutation({
	args: { slug: v.string() },
	returns: v.null(),
	handler: async (ctx, { slug }) => {
		requireLocal();
		const start = idsOf(slug);
		const users = await ctx.db
			.query('users')
			// `;` is the character after `:`, so this is every ID that starts with `start`.
			.withIndex('by_clerk_id', (q) =>
				q.gte('clerkId', start).lt('clerkId', `${start.slice(0, -1)};`)
			)
			.take(testFollowerBatch);
		for (const user of users) {
			const deliveries = await ctx.db
				.query('inboxDeliveries')
				.withIndex('by_subscriber_received', (q) => q.eq('subscriberId', user._id))
				.collect();
			for (const { _id } of deliveries) await ctx.db.delete(_id);
			await forgetInbox(ctx, user._id);
			const follows = await ctx.db
				.query('subscriptions')
				.withIndex('by_subscriber_publisher', (q) => q.eq('subscriberId', user._id))
				.collect();
			for (const follow of follows) {
				if (follow.revokedAt === undefined) {
					await followersChanged(ctx, follow.publisherId, -1);
					await topicChoiceChanged(ctx, follow, -1);
				}
				await ctx.db.delete(follow._id);
			}
			await ctx.db.delete(user._id);
		}
		if (users.length === testFollowerBatch) {
			await ctx.scheduler.runAfter(0, internal.testFollowers.remove, { slug });
		}
		return null;
	}
});
