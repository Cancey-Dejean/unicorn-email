import { ConvexError, v, type Infer } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { mutation, query, type MutationCtx, type QueryCtx } from './_generated/server';
import { unfollowWindowMs } from './lib/analytics';
import { getUser, requireIdentity, requireUser } from './lib/auth';
import { followersChanged } from './lib/followers';
import { followed } from './lib/planUsage';
import { bump } from './lib/promotionStats';
import { spendRate } from './lib/rateLimits';
import { topicChoiceChanged, topicsOf } from './lib/topicCounts';
import { withoutTakenDown } from './promotions';
import { notifyMode, type consentSource } from './schema';

/** The subscriber's unrevoked subscription to the publisher, or null when they don't follow it. */
export async function activeSubscription(
	ctx: QueryCtx | MutationCtx,
	subscriberId: Id<'users'>,
	publisherId: Id<'publishers'>
): Promise<Doc<'subscriptions'> | null> {
	return await ctx.db
		.query('subscriptions')
		.withIndex('by_subscriber_publisher', (q) =>
			q.eq('subscriberId', subscriberId).eq('publisherId', publisherId).eq('revokedAt', undefined)
		)
		.unique();
}

/**
 * Records the subscriber's consent to follow the publisher. A subscriber has at most one
 * unrevoked subscription per publisher: Convex has no unique constraints, so the index is
 * checked here, and mutations are serializable transactions, so two concurrent calls cannot
 * both insert. Following again while subscribed returns the same subscription, keeping its
 * original consent. After a revocation it inserts a new row, so earlier consent stays on record.
 * `topics` are the only ones they asked for (issue 79), already checked; without them, everything.
 */
export async function recordConsent(
	ctx: MutationCtx,
	{
		subscriberId,
		publisherId,
		source,
		topics
	}: {
		subscriberId: Id<'users'>;
		publisherId: Id<'publishers'>;
		source: Infer<typeof consentSource>;
		topics?: Id<'topics'>[];
	}
): Promise<Id<'subscriptions'>> {
	const existing = await activeSubscription(ctx, subscriberId, publisherId);
	if (existing) return existing._id;
	const now = Date.now();
	const id = await ctx.db.insert('subscriptions', {
		subscriberId,
		publisherId,
		source,
		consentedAt: now,
		...(topics ? { topics, topicsAt: now } : {})
	});
	await followersChanged(ctx, publisherId, 1);
	await topicChoiceChanged(ctx, { publisherId, topics }, 1);
	return id;
}

/** Changes what a follower asked for, and when, keeping the publisher's totals (issue 79). */
async function chooseTopics(
	ctx: MutationCtx,
	subscription: Doc<'subscriptions'>,
	topics: Id<'topics'>[] | undefined
) {
	await topicChoiceChanged(ctx, subscription, -1);
	await ctx.db.patch(subscription._id, { topics, topicsAt: Date.now() });
	await topicChoiceChanged(ctx, { publisherId: subscription.publisherId, topics }, 1);
}

/**
 * The topics a follower asked for, once each. Refuses with `INVALID` when there are none, which
 * would mean nothing at all, and with `TOPICS_CHANGED` when the publisher no longer lists one.
 */
async function checkedTopics(
	ctx: MutationCtx,
	publisherId: Id<'publishers'>,
	topics: Id<'topics'>[]
) {
	if (topics.length === 0) throw new ConvexError({ code: 'INVALID', field: 'topics' });
	const listed = new Set((await topicsOf(ctx, publisherId)).map((t) => t._id));
	if (topics.some((id) => !listed.has(id))) throw new ConvexError({ code: 'TOPICS_CHANGED' });
	return [...new Set(topics)];
}

/** Where a follow button may say the consent came from. `seed` is for the seed only. */
const followSource = v.union(
	v.literal('publisher_page'),
	v.literal('search'),
	v.literal('onboarding'),
	v.literal('discover'),
	v.literal('subscriptions'),
	v.literal('brands'),
	/** A publisher's shared follow link (issue 68). */
	v.literal('follow_link')
);

/**
 * The caller follows an approved publisher, recording when and where they consented (issue 39).
 * Following again while subscribed changes nothing but `topics`, which asks for only those (issue 79);
 * without it they get everything. Throws `NOT_FOUND` for a publisher that doesn't exist or isn't
 * approved, `TOPICS_CHANGED` for a topic it no longer lists, and `RATE_LIMITED` after too many
 * new follows.
 */
export const follow = mutation({
	args: {
		publisherId: v.id('publishers'),
		source: followSource,
		topics: v.optional(v.array(v.id('topics')))
	},
	returns: v.null(),
	handler: async (ctx, { publisherId, source, topics }) => {
		const user = await requireUser(ctx);
		const publisher = await ctx.db.get(publisherId);
		if (publisher === null || publisher.status !== 'approved') {
			throw new ConvexError({ code: 'NOT_FOUND' });
		}
		const asked = topics && (await checkedTopics(ctx, publisherId, topics));
		const active = await activeSubscription(ctx, user._id, publisherId);
		if (active === null) {
			await spendRate(ctx, 'follow', user._id);
			await recordConsent(ctx, { subscriberId: user._id, publisherId, source, topics: asked });
			await followed(ctx, publisher);
		} else if (asked) {
			// Followed meanwhile, as in another tab: what they just picked still counts.
			await chooseTopics(ctx, active, asked);
		}
		return null;
	}
});

/**
 * The caller unfollows a publisher: their consent is revoked, so future sends skip them. What
 * they already received stays in their inbox. Unfollowing a publisher they don't follow
 * changes nothing.
 */
export const unfollow = mutation({
	args: { publisherId: v.id('publishers') },
	returns: v.null(),
	handler: async (ctx, { publisherId }) => {
		const user = await requireUser(ctx);
		const subscription = await activeSubscription(ctx, user._id, publisherId);
		if (subscription === null) return null;
		const now = Date.now();
		await ctx.db.patch(subscription._id, { revokedAt: now });
		await followersChanged(ctx, publisherId, -1);
		await topicChoiceChanged(ctx, subscription, -1);
		// Counts against the promotions that arrived in the last week (issue 67), once each.
		const recent = await ctx.db
			.query('inboxDeliveries')
			.withIndex('by_subscriber_received', (q) =>
				q.eq('subscriberId', user._id).gte('receivedAt', now - unfollowWindowMs)
			)
			.collect();
		for (const delivery of recent) {
			if (delivery.publisherId !== publisherId || delivery.unfollowedAfter) continue;
			await ctx.db.patch(delivery._id, { unfollowedAfter: true });
			await bump(ctx, delivery, 'unfollowed', 1);
		}
		return null;
	}
});

/** The publishers the caller follows, by name, for the publisher filter and the follows list. */
export const following = query({
	args: {},
	returns: v.array(
		v.object({
			_id: v.id('publishers'),
			name: v.string(),
			slug: v.string(),
			category: v.string(),
			description: v.string(),
			cadence: v.optional(v.string()),
			followedAt: v.number(),
			/** Muted (issue 72): new promotions go straight to Archive. */
			muted: v.boolean()
		})
	),
	handler: async (ctx) => {
		await requireIdentity(ctx);
		// Signed in, but `users.ensureUser` hasn't created their row yet: nothing to show.
		const user = await getUser(ctx);
		if (user === null) return [];
		const subscriptions = await ctx.db
			.query('subscriptions')
			.withIndex('by_subscriber_revoked', (q) =>
				q.eq('subscriberId', user._id).eq('revokedAt', undefined)
			)
			.collect();
		const publishers = await Promise.all(
			subscriptions.map(async (subscription) => {
				const publisher = await ctx.db.get(subscription.publisherId);
				return (
					publisher && {
						_id: publisher._id,
						name: publisher.name,
						slug: publisher.slug,
						category: publisher.category,
						description: publisher.description,
						cadence: publisher.cadence,
						followedAt: subscription.consentedAt,
						muted: subscription.muted === true
					}
				);
			})
		);
		return publishers.filter((p) => p !== null).sort((a, b) => a.name.localeCompare(b.name));
	}
});

/** A publisher as the follow screens show it. */
const publisherCard = v.object({
	_id: v.id('publishers'),
	name: v.string(),
	slug: v.string(),
	category: v.string(),
	description: v.string(),
	cadence: v.optional(v.string())
});

function toCard(p: Doc<'publishers'>): Infer<typeof publisherCard> {
	return {
		_id: p._id,
		name: p.name,
		slug: p.slug,
		category: p.category,
		description: p.description,
		cadence: p.cadence
	};
}

/** IDs of the publishers `subscriberId` follows now. */
export async function followedIds(ctx: QueryCtx, subscriberId: Id<'users'>) {
	const follows = await ctx.db
		.query('subscriptions')
		.withIndex('by_subscriber_revoked', (q) =>
			q.eq('subscriberId', subscriberId).eq('revokedAt', undefined)
		)
		.collect();
	return new Set(follows.map((s) => s.publisherId));
}

/**
 * Every approved publisher, by name, and which of them the caller doesn't follow. No ranking
 * or profiling: Discover and the suggestions are alphabetical.
 */
export async function approvedAndUnfollowed(ctx: QueryCtx) {
	// A caller whose `users` row is still being created follows nobody yet.
	const user = await getUser(ctx);
	const approved = (
		await ctx.db
			.query('publishers')
			.withIndex('by_status', (q) => q.eq('status', 'approved'))
			.collect()
	).sort((a, b) => a.name.localeCompare(b.name));
	const followed = user ? await followedIds(ctx, user._id) : new Set<Id<'publishers'>>();
	return { approved, unfollowed: approved.filter((p) => !followed.has(p._id)) };
}

/** Most publishers `suggested` returns. */
export const maxSuggested = 12;

/** Up to `limit` approved publishers the caller doesn't follow, for the empty inbox. */
export const suggested = query({
	args: { limit: v.optional(v.number()) },
	returns: v.array(publisherCard),
	handler: async (ctx, { limit = maxSuggested }) => {
		await requireIdentity(ctx);
		const { unfollowed } = await approvedAndUnfollowed(ctx);
		return unfollowed.slice(0, Math.max(0, Math.min(limit, maxSuggested))).map(toCard);
	}
});

/**
 * Discover (issue 135): every approved publisher the caller doesn't follow, and the categories
 * of all approved publishers, so a category whose publishers are all followed still shows.
 */
export const discover = query({
	args: {},
	returns: v.object({ publishers: v.array(publisherCard), categories: v.array(v.string()) }),
	handler: async (ctx) => {
		await requireIdentity(ctx);
		const { approved, unfollowed } = await approvedAndUnfollowed(ctx);
		const categories = [...new Set(approved.map((p) => p.category))].sort((a, b) =>
			a.localeCompare(b)
		);
		return { publishers: unfollowed.map(toCard), categories };
	}
});

/**
 * Subscriptions (issue 135): the publishers the caller follows, and those they unfollowed whose
 * promotions are still in their inbox, by name, with when the latest one arrived. Reads the
 * caller's deliveries once, like `inbox.counts`.
 */
export const overview = query({
	args: {},
	returns: v.array(
		v.object({
			publisher: publisherCard,
			following: v.boolean(),
			lastReceivedAt: v.optional(v.number()),
			/** What it may notify them by (issue 71); absent when nothing or not followed. */
			notify: v.optional(notifyMode),
			/** Muted (issue 72): new promotions go straight to Archive. */
			muted: v.boolean(),
			/** What it writes about (issue 79), when followed; empty when it lists nothing. */
			topics: v.array(v.object({ _id: v.id('topics'), name: v.string(), says: v.string() })),
			/** Those of `topics` they asked for; absent when they get everything. */
			chosen: v.optional(v.array(v.id('topics')))
		})
	),
	handler: async (ctx) => {
		await requireIdentity(ctx);
		// Signed in, but `users.ensureUser` hasn't created their row yet: nothing to show.
		const user = await getUser(ctx);
		if (user === null) return [];
		const follows = await ctx.db
			.query('subscriptions')
			.withIndex('by_subscriber_revoked', (q) =>
				q.eq('subscriberId', user._id).eq('revokedAt', undefined)
			)
			.collect();
		const followed = new Set(follows.map((s) => s.publisherId));
		const notify = new Map(follows.map((s) => [s.publisherId, s.notify]));
		const muted = new Set(follows.filter((s) => s.muted).map((s) => s.publisherId));
		const lastReceived = new Map<Id<'publishers'>, number>();
		const deliveries = await ctx.db
			.query('inboxDeliveries')
			.withIndex('by_subscriber_archived', (q) =>
				q.eq('subscriberId', user._id).eq('hidden', false)
			)
			.collect();
		for (const d of await withoutTakenDown(ctx, deliveries)) {
			lastReceived.set(d.publisherId, Math.max(lastReceived.get(d.publisherId) ?? 0, d.receivedAt));
		}
		const ids = new Set([...followed, ...lastReceived.keys()]);
		const publishers = await Promise.all([...ids].map((id) => ctx.db.get(id)));
		const asked = new Map(follows.map((s) => [s.publisherId, s.topics]));
		return await Promise.all(
			publishers
				.filter((p) => p !== null)
				.sort((a, b) => a.name.localeCompare(b.name))
				.map(async (p) => {
					const topics = followed.has(p._id) ? await topicsOf(ctx, p._id) : [];
					const chosen = asked.get(p._id);
					return {
						publisher: toCard(p),
						following: followed.has(p._id),
						lastReceivedAt: lastReceived.get(p._id),
						notify: notify.get(p._id),
						muted: muted.has(p._id),
						topics: topics.map(({ _id, name, says }) => ({ _id, name, says })),
						chosen: chosen && topics.map((t) => t._id).filter((id) => chosen.includes(id))
					};
				})
		);
	}
});

/**
 * Mutes or unmutes a publisher the caller follows (issue 72). Muted, its new promotions go
 * straight to Archive, unread, with no browser notification; nothing already received moves, and
 * the digest still lists them. Throws `NOT_FOLLOWING`: muting lives on the follow.
 */
export const setMuted = mutation({
	args: { publisherId: v.id('publishers'), muted: v.boolean() },
	returns: v.null(),
	handler: async (ctx, { publisherId, muted }) => {
		const user = await requireUser(ctx);
		const subscription = await activeSubscription(ctx, user._id, publisherId);
		if (subscription === null) throw new ConvexError({ code: 'NOT_FOLLOWING' });
		await ctx.db.patch(subscription._id, { muted: muted ? true : undefined });
		return null;
	}
});

/**
 * Asks a publisher the caller follows for only some of its topics, or, with null, everything
 * (issue 79). Starts with what is delivered next; nothing already received moves. Throws
 * `NOT_FOLLOWING`, `INVALID` for no topics at all, which is unfollowing, and `TOPICS_CHANGED`.
 */
export const setTopics = mutation({
	args: {
		publisherId: v.id('publishers'),
		topics: v.union(v.array(v.id('topics')), v.null())
	},
	returns: v.null(),
	handler: async (ctx, { publisherId, topics }) => {
		const user = await requireUser(ctx);
		const subscription = await activeSubscription(ctx, user._id, publisherId);
		if (subscription === null) throw new ConvexError({ code: 'NOT_FOLLOWING' });
		const next = topics === null ? undefined : await checkedTopics(ctx, publisherId, topics);
		await chooseTopics(ctx, subscription, next);
		return null;
	}
});
