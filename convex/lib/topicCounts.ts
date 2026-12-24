// How many of a publisher's followers chose which topics (issue 79), without reading every
// subscription, as `followers.ts` does for the follower count. People pick several topics, so
// counts per topic can't say how many picked at least one of two; `topicChoices` instead keeps one
// row per set of topics somebody has, with how many have exactly that set. Eight topics make at
// most 255 sets. Followers who get everything have no row. Totals only; nobody is named.
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { followerCount } from './followers';
import { wants } from './topics';

type Ctx = QueryCtx | MutationCtx;

/** The topics the publisher lists now, oldest first. */
export async function topicsOf(ctx: Ctx, publisherId: Id<'publishers'>) {
	return await ctx.db
		.query('topics')
		.withIndex('by_publisher_removed', (q) =>
			q.eq('publisherId', publisherId).eq('removedAt', undefined)
		)
		.collect();
}

/** Every set of topics the publisher's followers have, with how many have it. */
export async function choicesOf(ctx: Ctx, publisherId: Id<'publishers'>) {
	return await ctx.db
		.query('topicChoices')
		.withIndex('by_publisher_key', (q) => q.eq('publisherId', publisherId))
		.collect();
}

/**
 * Call after an active subscription with `topics` was added (1), or was revoked or changed to
 * other topics (-1), in the same mutation. Nothing to do for one that gets everything.
 */
export async function topicChoiceChanged(
	ctx: MutationCtx,
	{ publisherId, topics }: Pick<Doc<'subscriptions'>, 'publisherId' | 'topics'>,
	delta: 1 | -1
) {
	if (topics === undefined) return;
	const sorted = topics.toSorted();
	const key = sorted.join(',');
	const row = await ctx.db
		.query('topicChoices')
		.withIndex('by_publisher_key', (q) => q.eq('publisherId', publisherId).eq('key', key))
		.unique();
	const count = (row?.count ?? 0) + delta;
	if (row === null) {
		if (count > 0) await ctx.db.insert('topicChoices', { publisherId, key, topics: sorted, count });
	} else if (count > 0) await ctx.db.patch(row._id, { count });
	else await ctx.db.delete(row._id);
}

/** How many followers a send about `topics` reaches now, or one to everyone without them. */
export async function audienceOf(
	ctx: Ctx,
	publisherId: Id<'publishers'>,
	topics: Id<'topics'>[] | undefined
) {
	const followers = await followerCount(ctx, publisherId);
	if (topics === undefined) return followers;
	const left = (await choicesOf(ctx, publisherId))
		.filter((choice) => !wants(choice.topics, topics))
		.reduce((sum, choice) => sum + choice.count, 0);
	return Math.max(0, followers - left);
}
