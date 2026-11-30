// How many active followers a publisher has (issue 80). Counting the subscriptions themselves reads
// every one in a single transaction, which Convex refuses past its read limits: a publisher with
// 100,000 followers couldn't publish, or open the studio. So the count is kept in `followerCounts`,
// changed in the same transaction as each follow and unfollow.
//
// A publisher whose followers haven't changed since this was added has no row yet: its count is
// read from the subscriptions, as before, and stored the first time it changes.
import type { Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';

async function countRow(ctx: QueryCtx | MutationCtx, publisherId: Id<'publishers'>) {
	return await ctx.db
		.query('followerCounts')
		.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
		.unique();
}

/** Reads every active subscription: only for a publisher with no stored count yet. */
async function countSubscriptions(ctx: QueryCtx | MutationCtx, publisherId: Id<'publishers'>) {
	return (
		await ctx.db
			.query('subscriptions')
			.withIndex('by_publisher_revoked', (q) =>
				q.eq('publisherId', publisherId).eq('revokedAt', undefined)
			)
			.collect()
	).length;
}

/** The publisher's active followers. A total only; nobody is named. */
export async function followerCount(ctx: QueryCtx | MutationCtx, publisherId: Id<'publishers'>) {
	const row = await countRow(ctx, publisherId);
	return row === null ? await countSubscriptions(ctx, publisherId) : row.count;
}

/**
 * Call after `delta` active subscriptions to the publisher were added (positive) or revoked
 * (negative), in the same mutation.
 */
export async function followersChanged(
	ctx: MutationCtx,
	publisherId: Id<'publishers'>,
	delta: number
) {
	if (delta === 0) return;
	const row = await countRow(ctx, publisherId);
	if (row === null) {
		// Counted after the change, so it already includes it.
		await ctx.db.insert('followerCounts', {
			publisherId,
			count: await countSubscriptions(ctx, publisherId)
		});
	} else {
		await ctx.db.patch(row._id, { count: Math.max(0, row.count + delta) });
	}
}
