import { ConvexError, v, type Infer } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { mutation, query, type MutationCtx, type QueryCtx } from './_generated/server';
import { getUser, requireIdentity, requireUser } from './lib/auth';
import type { consentSource } from './schema';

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
 */
export async function recordConsent(
	ctx: MutationCtx,
	{
		subscriberId,
		publisherId,
		source
	}: {
		subscriberId: Id<'users'>;
		publisherId: Id<'publishers'>;
		source: Infer<typeof consentSource>;
	}
): Promise<Id<'subscriptions'>> {
	const existing = await activeSubscription(ctx, subscriberId, publisherId);
	if (existing) return existing._id;
	return await ctx.db.insert('subscriptions', {
		subscriberId,
		publisherId,
		source,
		consentedAt: Date.now()
	});
}

/** Where a follow button may say the consent came from. `seed` is for the seed only. */
const followSource = v.union(
	v.literal('publisher_page'),
	v.literal('search'),
	v.literal('onboarding')
);

/**
 * The caller follows an approved publisher, recording when and where they consented (issue 39).
 * Following again while subscribed changes nothing. Throws `NOT_FOUND` for a publisher that
 * doesn't exist or isn't approved.
 */
export const follow = mutation({
	args: { publisherId: v.id('publishers'), source: followSource },
	returns: v.null(),
	handler: async (ctx, { publisherId, source }) => {
		const user = await requireUser(ctx);
		const publisher = await ctx.db.get(publisherId);
		if (publisher === null || publisher.status !== 'approved') {
			throw new ConvexError({ code: 'NOT_FOUND' });
		}
		await recordConsent(ctx, { subscriberId: user._id, publisherId, source });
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
		if (subscription) await ctx.db.patch(subscription._id, { revokedAt: Date.now() });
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
			followedAt: v.number()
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
						followedAt: subscription.consentedAt
					}
				);
			})
		);
		return publishers.filter((p) => p !== null).sort((a, b) => a.name.localeCompare(b.name));
	}
});

/** Most publishers `suggested` returns. */
export const maxSuggested = 12;

/**
 * Approved publishers the caller doesn't follow, by name, for the empty inbox's suggestions
 * (and Discover, issue 135). No ranking or profiling: an alphabetical slice.
 */
export const suggested = query({
	args: { limit: v.optional(v.number()) },
	returns: v.array(
		v.object({
			_id: v.id('publishers'),
			name: v.string(),
			slug: v.string(),
			category: v.string(),
			description: v.string(),
			cadence: v.optional(v.string())
		})
	),
	handler: async (ctx, { limit = maxSuggested }) => {
		await requireIdentity(ctx);
		// A caller whose `users` row is still being created follows nobody yet.
		const user = await getUser(ctx);
		const approved = await ctx.db
			.query('publishers')
			.withIndex('by_status', (q) => q.eq('status', 'approved'))
			.collect();
		const follows = user
			? await ctx.db
					.query('subscriptions')
					.withIndex('by_subscriber_revoked', (q) =>
						q.eq('subscriberId', user._id).eq('revokedAt', undefined)
					)
					.collect()
			: [];
		const followed = new Set(follows.map((s) => s.publisherId));
		return approved
			.filter((p) => !followed.has(p._id))
			.sort((a, b) => a.name.localeCompare(b.name))
			.slice(0, Math.max(0, Math.min(limit, maxSuggested)))
			.map((p) => ({
				_id: p._id,
				name: p.name,
				slug: p.slug,
				category: p.category,
				description: p.description,
				cadence: p.cadence
			}));
	}
});
