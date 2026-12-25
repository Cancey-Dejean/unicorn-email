// How many deliveries each of a subscriber's folders holds (issue 80). Counting them meant
// reading the whole inbox, which Convex refuses past 32,000 documents: an inbox that big
// couldn't show its folder tabs. So the counts are kept in `inboxCounts`, changed in the same
// transaction as each delivery that arrives or changes.
//
// An inbox that hasn't changed since this was added has no row yet: its counts are read from the
// deliveries, as before, and stored the first time one changes. Taken-down promotions still
// count in the row; `visibleCounts` takes them off when it's read.
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';

export type FolderCounts = {
	inbox: number;
	unread: number;
	favorites: number;
	archive: number;
	deleted: number;
};
type Flags = Pick<Doc<'inboxDeliveries'>, 'hidden' | 'archived' | 'read' | 'favorite'>;

const folders = ['inbox', 'unread', 'favorites', 'archive', 'deleted'] as const;
export const noCounts: FolderCounts = { inbox: 0, unread: 0, favorites: 0, archive: 0, deleted: 0 };

/** The folders a delivery counts in: only Deleted once deleted. */
export function countsOf(d: Flags): FolderCounts {
	if (d.hidden) return { ...noCounts, deleted: 1 };
	return {
		inbox: Number(!d.archived),
		unread: Number(!d.archived && !d.read),
		favorites: Number(d.favorite),
		archive: Number(d.archived),
		deleted: 0
	};
}

function plus(a: FolderCounts, b: FolderCounts, sign = 1): FolderCounts {
	return {
		inbox: a.inbox + sign * b.inbox,
		unread: a.unread + sign * b.unread,
		favorites: a.favorites + sign * b.favorites,
		archive: a.archive + sign * b.archive,
		deleted: a.deleted + sign * b.deleted
	};
}

/** What changing a delivery from `before` to `after` does to the counts; null is no delivery. */
export function change(before: Flags | null, after: Flags | null): FolderCounts {
	return plus(after ? countsOf(after) : noCounts, before ? countsOf(before) : noCounts, -1);
}

async function countRow(ctx: QueryCtx | MutationCtx, subscriberId: Id<'users'>) {
	return await ctx.db
		.query('inboxCounts')
		.withIndex('by_subscriber', (q) => q.eq('subscriberId', subscriberId))
		.unique();
}

/** Reads every delivery the subscriber has: only for an inbox with no stored counts yet. */
async function countDeliveries(ctx: QueryCtx | MutationCtx, subscriberId: Id<'users'>) {
	let counts = noCounts;
	for await (const d of ctx.db
		.query('inboxDeliveries')
		.withIndex('by_subscriber_received', (q) => q.eq('subscriberId', subscriberId))) {
		counts = plus(counts, countsOf(d));
	}
	return counts;
}

/** Counts the deleted ones, for counts stored before Deleted was a folder. */
async function countDeleted(ctx: QueryCtx | MutationCtx, subscriberId: Id<'users'>) {
	let deleted = 0;
	for await (const _ of ctx.db
		.query('inboxDeliveries')
		.withIndex('by_subscriber_hidden', (q) =>
			q.eq('subscriberId', subscriberId).eq('hidden', true)
		)) {
		deleted++;
	}
	return deleted;
}

/**
 * Call after a subscriber's deliveries arrived or changed by `delta` (from `change`), in the
 * same mutation.
 */
export async function inboxChanged(
	ctx: MutationCtx,
	subscriberId: Id<'users'>,
	delta: FolderCounts
) {
	if (folders.every((f) => delta[f] === 0)) return;
	const row = await countRow(ctx, subscriberId);
	if (row === null) {
		// Counted after the change, so it already includes it.
		await ctx.db.insert('inboxCounts', {
			subscriberId,
			...(await countDeliveries(ctx, subscriberId))
		});
	} else {
		// Counted after the change, so take it off again before adding it with the rest.
		const deleted = row.deleted ?? (await countDeleted(ctx, subscriberId)) - delta.deleted;
		const next = plus({ ...row, deleted }, delta);
		await ctx.db.patch(row._id, {
			inbox: Math.max(0, next.inbox),
			unread: Math.max(0, next.unread),
			favorites: Math.max(0, next.favorites),
			archive: Math.max(0, next.archive),
			deleted: Math.max(0, next.deleted)
		});
	}
}

/** Deletes the stored counts, once the subscriber's deliveries are all deleted. */
export async function forgetInbox(ctx: MutationCtx, subscriberId: Id<'users'>) {
	const row = await countRow(ctx, subscriberId);
	if (row) await ctx.db.delete(row._id);
}

/**
 * Each folder's count, with deleted deliveries only in Deleted, leaving out those of taken-down promotions. Reads the
 * stored row, then the subscriber's deliveries of each taken-down promotion.
 */
export async function visibleCounts(
	ctx: QueryCtx | MutationCtx,
	subscriberId: Id<'users'>
): Promise<FolderCounts> {
	const row = await countRow(ctx, subscriberId);
	let counts: FolderCounts = row
		? {
				inbox: row.inbox,
				unread: row.unread,
				favorites: row.favorites,
				archive: row.archive,
				deleted: row.deleted ?? (await countDeleted(ctx, subscriberId))
			}
		: await countDeliveries(ctx, subscriberId);
	for await (const promotion of ctx.db
		.query('promotions')
		.withIndex('by_status', (q) => q.eq('status', 'removed'))) {
		for await (const d of ctx.db
			.query('inboxDeliveries')
			.withIndex('by_subscriber_promotion', (q) =>
				q.eq('subscriberId', subscriberId).eq('promotionId', promotion._id)
			)) {
			counts = plus(counts, countsOf(d), -1);
		}
	}
	return counts;
}
