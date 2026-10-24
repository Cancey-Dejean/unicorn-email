import type { Infer } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import type { MutationCtx, QueryCtx } from './_generated/server';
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
