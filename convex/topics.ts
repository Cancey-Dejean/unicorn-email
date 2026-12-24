import { ConvexError, v } from 'convex/values';
import type { Id } from './_generated/dataModel';
import { mutation, query, type MutationCtx } from './_generated/server';
import { shownCount } from './lib/analytics';
import { requireIdentity, requirePublisherMember } from './lib/auth';
import { followerCount } from './lib/followers';
import { spendRate } from './lib/rateLimits';
import { audienceOf, choicesOf, topicsOf } from './lib/topicCounts';
import { maxTopicName, maxTopics, maxTopicSays, roundedCount } from './lib/topics';

// Topics (issue 79, design 33 option 1). A publisher lists what it writes about; followers may ask
// for only some of it, in `subscriptions`; and a send can be about some topics, in `campaigns`.
// The publisher's members see totals only, never who chose what, and no count under ten.

const text = (value: string, field: 'name' | 'says', max: number) => {
	const trimmed = value.trim();
	if (!trimmed || trimmed.length > max) throw new ConvexError({ code: 'INVALID', field, max });
	return trimmed;
};

/** Refuses with `NAME_TAKEN` a name another of the publisher's topics has, whatever its case. */
async function checkedWords(
	ctx: MutationCtx,
	publisherId: Id<'publishers'>,
	words: { name: string; says: string },
	self?: Id<'topics'>
) {
	const name = text(words.name, 'name', maxTopicName);
	const says = text(words.says, 'says', maxTopicSays);
	const others = (await topicsOf(ctx, publisherId)).filter((t) => t._id !== self);
	if (others.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
		throw new ConvexError({ code: 'NAME_TAKEN' });
	}
	return { name, says, others };
}

/** The topic, if it is still listed. Callers then check membership. */
async function listedTopic(ctx: MutationCtx, topicId: Id<'topics'>) {
	const topic = await ctx.db.get(topicId);
	if (topic === null || topic.removedAt !== undefined) {
		throw new ConvexError({ code: 'NOT_FOUND' });
	}
	return topic;
}

/** The studio's Topics page, and the Publish panel's choices. */
export const list = query({
	args: { publisherId: v.id('publishers') },
	returns: v.object({
		followers: v.number(),
		/** Followers who asked for only some topics; null under ten, as are the counts below. */
		chose: v.union(v.number(), v.null()),
		topics: v.array(
			v.object({
				_id: v.id('topics'),
				name: v.string(),
				says: v.string(),
				count: v.union(v.number(), v.null())
			})
		)
	}),
	handler: async (ctx, { publisherId }) => {
		await requirePublisherMember(ctx, publisherId);
		const choices = await choicesOf(ctx, publisherId);
		const sum = (rows: typeof choices) => shownCount(rows.reduce((n, row) => n + row.count, 0));
		return {
			followers: await followerCount(ctx, publisherId),
			chose: sum(choices),
			topics: (await topicsOf(ctx, publisherId)).map(({ _id, name, says }) => ({
				_id,
				name,
				says,
				count: sum(choices.filter((choice) => choice.topics.includes(_id)))
			}))
		};
	}
});

/**
 * About how many followers a send about `topics` would reach, and how many of them get everything.
 * Rounded, and null under ten: see `roundedCount`. A topic no longer listed counts for nothing.
 */
export const audience = query({
	args: { publisherId: v.id('publishers'), topics: v.array(v.id('topics')) },
	returns: v.object({
		total: v.union(v.number(), v.null()),
		everything: v.union(v.number(), v.null())
	}),
	handler: async (ctx, { publisherId, topics }) => {
		await requirePublisherMember(ctx, publisherId);
		const listed = new Set((await topicsOf(ctx, publisherId)).map((t) => t._id));
		const about = topics.filter((id) => listed.has(id));
		return {
			total: roundedCount(await audienceOf(ctx, publisherId, about)),
			everything: roundedCount(await audienceOf(ctx, publisherId, []))
		};
	}
});

/** What a brand writes about, for the follow dialog: no counts. Empty when it lists none. */
export const ofBrand = query({
	args: { publisherId: v.id('publishers') },
	returns: v.array(v.object({ _id: v.id('topics'), name: v.string(), says: v.string() })),
	handler: async (ctx, { publisherId }) => {
		await requireIdentity(ctx);
		const publisher = await ctx.db.get(publisherId);
		if (publisher?.status !== 'approved') return [];
		return (await topicsOf(ctx, publisherId)).map(({ _id, name, says }) => ({ _id, name, says }));
	}
});

/** Lists a new topic. Nobody has chosen it yet, so followers with topics don't get it. */
export const add = mutation({
	args: { publisherId: v.id('publishers'), name: v.string(), says: v.string() },
	returns: v.id('topics'),
	handler: async (ctx, { publisherId, ...words }) => {
		await requirePublisherMember(ctx, publisherId);
		const { name, says, others } = await checkedWords(ctx, publisherId, words);
		if (others.length >= maxTopics) throw new ConvexError({ code: 'TOO_MANY', limit: maxTopics });
		await spendRate(ctx, 'topic', publisherId);
		return await ctx.db.insert('topics', { publisherId, name, says });
	}
});

/** Rewords a topic. Whoever chose it keeps it. */
export const edit = mutation({
	args: { topicId: v.id('topics'), name: v.string(), says: v.string() },
	returns: v.null(),
	handler: async (ctx, { topicId, ...words }) => {
		const topic = await listedTopic(ctx, topicId);
		await requirePublisherMember(ctx, topic.publisherId);
		const { name, says } = await checkedWords(ctx, topic.publisherId, words, topicId);
		await ctx.db.patch(topicId, { name, says });
		return null;
	}
});

/**
 * Takes a topic off the list. Followers who chose it keep their other topics, and one left with
 * none is not switched to everything, which they never asked for: they get what goes to everyone
 * until they choose again. The row stays, for the names in their record of what they chose.
 */
export const remove = mutation({
	args: { topicId: v.id('topics') },
	returns: v.null(),
	handler: async (ctx, { topicId }) => {
		const topic = await listedTopic(ctx, topicId);
		await requirePublisherMember(ctx, topic.publisherId);
		await ctx.db.patch(topicId, { removedAt: Date.now() });
		return null;
	}
});
