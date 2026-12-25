// How many active followers a publisher has (issue 80). Counting the subscriptions themselves reads
// every one in a single transaction, which Convex refuses past its read limits: a publisher with
// 100,000 followers couldn't publish, or open the studio. So the count is kept in `followerCounts`,
// changed in the same transaction as each follow and unfollow.
//
// A publisher whose followers haven't changed since this was added has no row yet: its count is
// read from the subscriptions, as before, and stored the first time it changes.
import type { Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { monthKey, monthStart, recentMonths, type MonthCount } from './months';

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

/** How many months of totals are kept. */
const keptMonths = 12;
/** The most subscriptions read to work out the totals of months before they were kept. */
const maxHistory = 1000;

/**
 * Each month's total, for a publisher with none stored: worked out from its subscriptions, past
 * ones too, or this month's alone when there are too many to read.
 */
async function monthsFromSubscriptions(
	ctx: QueryCtx | MutationCtx,
	publisherId: Id<'publishers'>,
	count: number
): Promise<MonthCount[]> {
	const months = recentMonths(keptMonths);
	const all = await ctx.db
		.query('subscriptions')
		.withIndex('by_publisher_revoked', (q) => q.eq('publisherId', publisherId))
		.take(maxHistory + 1);
	if (all.length > maxHistory) return [{ month: months.at(-1)!, count }];
	return months.map((month, i) => {
		if (i === months.length - 1) return { month, count };
		const end = monthStart(months[i + 1]);
		return {
			month,
			count: all.filter((s) => s.consentedAt < end && (s.revokedAt ?? Infinity) >= end).length
		};
	});
}

/**
 * The publisher's followers at the end of each of the last `n` months, and so far this month.
 * Starts later when earlier totals aren't known. Totals only; nobody is named.
 */
export async function followersByMonth(
	ctx: QueryCtx | MutationCtx,
	publisherId: Id<'publishers'>,
	n: number
): Promise<MonthCount[]> {
	const row = await countRow(ctx, publisherId);
	const known =
		row?.months ??
		(await monthsFromSubscriptions(ctx, publisherId, await followerCount(ctx, publisherId)));
	return recentMonths(n).flatMap((month) => {
		const last = known.findLast((m) => m.month <= month);
		return last ? [{ month, count: last.count }] : [];
	});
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
	// Without a row it's counted after the change, so it already includes it.
	const count =
		row === null ? await countSubscriptions(ctx, publisherId) : Math.max(0, row.count + delta);
	const month = monthKey(Date.now());
	const months = row?.months
		? [...row.months.filter((m) => m.month !== month), { month, count }].slice(-keptMonths)
		: await monthsFromSubscriptions(ctx, publisherId, count);
	if (row === null) await ctx.db.insert('followerCounts', { publisherId, count, months });
	else await ctx.db.patch(row._id, { count, months });
}
