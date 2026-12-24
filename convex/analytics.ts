import { ConvexError, v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { query, type QueryCtx } from './_generated/server';
import { analyticsSince, minimumCohort, shownCount } from './lib/analytics';
import { requirePublisherMember } from './lib/auth';
import { opensOf } from './lib/subjectTests';
import { publisherCount } from './lib/topics';

// A promotion's report (issue 67, design 19 option 2, "A report per promotion"): delivered,
// opened, opened full screen, favorited and unfollowed within a week, as totals only. No query
// here names or links to a subscriber, and a count from fewer than `minimumCohort` people comes
// back as null, so the numbers can't point to someone. A send to fewer than that shows nothing.

const totals = v.object({
	delivered: v.union(v.number(), v.null()),
	opened: v.union(v.number(), v.null()),
	expanded: v.union(v.number(), v.null()),
	favorited: v.union(v.number(), v.null()),
	unfollowed: v.union(v.number(), v.null())
});

type Raw = {
	delivered: number;
	opened: number;
	expanded: number;
	favorited: number;
	unfollowed: number;
};

/** The promotion's campaigns that went out to followers. */
async function sendsOf(ctx: QueryCtx, promotionId: Id<'promotions'>) {
	return (
		await ctx.db
			.query('campaigns')
			.withIndex('by_promotion', (q) => q.eq('promotionId', promotionId))
			.collect()
	).filter((c) => c.delivered > 0);
}

async function rawTotals(ctx: QueryCtx, promotionId: Id<'promotions'>, sends: Doc<'campaigns'>[]) {
	const stats = await ctx.db
		.query('promotionStats')
		.withIndex('by_promotion', (q) => q.eq('promotionId', promotionId))
		.unique();
	// Rounded down for a send by topic (issue 79), so nothing else may be more than it.
	const delivered = sends.reduce((n, c) => n + publisherCount(c, c.delivered), 0);
	const atMost = (n = 0) => Math.min(n, delivered);
	return {
		delivered,
		opened: atMost(stats?.opened),
		expanded: atMost(stats?.expanded),
		favorited: atMost(stats?.favorited),
		unfollowed: atMost(stats?.unfollowed)
	};
}

/** Each count, or null when it's from too few people; all null for a send to too few. */
function shown(raw: Raw) {
	if (raw.delivered < minimumCohort) {
		return { delivered: null, opened: null, expanded: null, favorited: null, unfollowed: null };
	}
	return {
		delivered: raw.delivered,
		opened: shownCount(raw.opened),
		expanded: shownCount(raw.expanded),
		favorited: shownCount(raw.favorited),
		unfollowed: shownCount(raw.unfollowed)
	};
}

/** A promotion's totals as its publisher may see them, over everything it was sent in. */
export const totalsOf = async (ctx: QueryCtx, promotionId: Id<'promotions'>) =>
	shown(await rawTotals(ctx, promotionId, await sendsOf(ctx, promotionId)));

const firstSent = (sends: Doc<'campaigns'>[]) => Math.min(...sends.map((c) => c.startedAt));

async function titleOf(ctx: QueryCtx, promotion: Doc<'promotions'>) {
	const revision = promotion.currentRevisionId
		? await ctx.db.get(promotion.currentRevisionId)
		: null;
	return revision?.title ?? promotion.title;
}

/** The publisher's promotions that went out to followers, newest first, for the report's picker. */
export const sent = query({
	args: { publisherId: v.id('publishers') },
	returns: v.array(
		v.object({ promotionId: v.id('promotions'), title: v.string(), sentAt: v.number() })
	),
	handler: async (ctx, { publisherId }) => {
		await requirePublisherMember(ctx, publisherId);
		const campaigns = (
			await ctx.db
				.query('campaigns')
				.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
				.collect()
		).filter((c) => c.delivered > 0);
		const first = new Map<Id<'promotions'>, number>();
		for (const c of campaigns) {
			first.set(c.promotionId, Math.min(first.get(c.promotionId) ?? Infinity, c.startedAt));
		}
		const rows = await Promise.all(
			[...first].map(async ([promotionId, sentAt]) => {
				const promotion = await ctx.db.get(promotionId);
				return promotion && { promotionId, title: await titleOf(ctx, promotion), sentAt };
			})
		);
		return rows.filter((r) => r !== null).sort((a, b) => b.sentAt - a.sentAt);
	}
});

const testOfSend = v.object({
	campaignId: v.id('campaigns'),
	/** A then B: how many got each, and opened it, until one was chosen. */
	subjects: v.array(
		v.object({
			title: v.string(),
			delivered: v.union(v.number(), v.null()),
			opened: v.union(v.number(), v.null())
		})
	),
	/** Followers who get the subject chosen. */
	rest: v.number(),
	hours: v.number(),
	/** Its copies going out, opens being counted, paused in either, stopped, or one chosen. */
	state: v.union(
		v.literal('sending'),
		v.literal('waiting'),
		v.literal('paused'),
		v.literal('stopped'),
		v.literal('chosen')
	),
	endsAt: v.optional(v.number()),
	chosen: v.optional(v.union(v.literal(0), v.literal(1))),
	how: v.optional(v.union(v.literal('opened'), v.literal('close'), v.literal('picked'))),
	chosenAt: v.optional(v.number())
});

/** The promotion's latest subject test (issue 79), as totals fit to show, or undefined. */
async function testOf(ctx: QueryCtx, sends: Doc<'campaigns'>[]) {
	const campaign = sends.findLast((c) => c.subjectTest !== undefined);
	const test = campaign?.subjectTest;
	if (!campaign || !test) return undefined;
	const { result } = test;
	const opened = await opensOf(ctx, campaign);
	const inTest = test.delivered[0] + test.delivered[1];
	return {
		campaignId: campaign._id,
		subjects: await Promise.all(
			test.revisionIds.map(async (id, i) => {
				const delivered = publisherCount(campaign, test.delivered[i]);
				return {
					title: (await ctx.db.get(id))!.title,
					delivered: shownCount(delivered),
					opened: shownCount(Math.min(opened[i], delivered))
				};
			})
		),
		// Those counted at the start, or, once everyone has it, those who really got it.
		rest: publisherCount(
			campaign,
			Math.max(
				0,
				(campaign.status === 'published' ? campaign.delivered : campaign.audience) - inTest
			)
		),
		hours: test.hours,
		state: result
			? ('chosen' as const)
			: campaign.status === 'paused' || campaign.status === 'failed'
				? ('paused' as const)
				: campaign.status === 'canceled'
					? ('stopped' as const)
					: test.endsAt === undefined
						? ('sending' as const)
						: ('waiting' as const),
		endsAt: test.endsAt,
		chosen: result?.chosen,
		how: result?.how,
		chosenAt: result?.at
	};
}

/**
 * A promotion's report, and the publisher's usual over its three previous sends. Members only.
 * `countingSince` is set when the promotion went out before opens and the rest were counted.
 */
export const report = query({
	// A string, as it comes from the URL: one that isn't a promotion ID is simply not found.
	args: { promotionId: v.string() },
	returns: v.object({
		title: v.string(),
		sentAt: v.number(),
		totals,
		/** Summed over up to three earlier sends to enough people, for "usually". */
		usual: v.union(totals, v.null()),
		countingSince: v.optional(v.number()),
		test: v.optional(testOfSend)
	}),
	handler: async (ctx, args) => {
		const promotionId = ctx.db.normalizeId('promotions', args.promotionId);
		const promotion = promotionId && (await ctx.db.get(promotionId));
		if (!promotionId || !promotion) throw new ConvexError({ code: 'NOT_FOUND' });
		await requirePublisherMember(ctx, promotion.publisherId);
		const sends = await sendsOf(ctx, promotionId);
		if (sends.length === 0) throw new ConvexError({ code: 'NOT_SENT' });
		const sentAt = firstSent(sends);

		// The three sends before this one, each to enough people.
		const earlier = (
			await ctx.db
				.query('campaigns')
				.withIndex('by_publisher', (q) => q.eq('publisherId', promotion.publisherId))
				.collect()
		).filter((c) => c.delivered > 0 && c.promotionId !== promotionId && c.startedAt < sentAt);
		const earlierPromotions = [
			...new Set(earlier.sort((a, b) => b.startedAt - a.startedAt).map((c) => c.promotionId))
		];
		const sum: Raw = { delivered: 0, opened: 0, expanded: 0, favorited: 0, unfollowed: 0 };
		let counted = 0;
		for (const id of earlierPromotions) {
			if (counted === 3) break;
			const raw = await rawTotals(
				ctx,
				id,
				earlier.filter((c) => c.promotionId === id)
			);
			if (raw.delivered < minimumCohort) continue;
			for (const key of Object.keys(sum) as (keyof Raw)[]) sum[key] += raw[key];
			counted++;
		}

		return {
			title: await titleOf(ctx, promotion),
			sentAt,
			totals: shown(await rawTotals(ctx, promotionId, sends)),
			usual: counted ? shown(sum) : null,
			countingSince: sentAt < analyticsSince ? analyticsSince : undefined,
			test: await testOf(ctx, sends)
		};
	}
});

/**
 * A promotion's engagement (ADR-004, issue 76): for each event its interactive components
 * reported, how many deliveries reported it. Members only. Like the report, a count from fewer
 * than `minimumCohort` deliveries is null, and a send to fewer than that shows nothing.
 */
export const engagement = query({
	args: { promotionId: v.string() },
	returns: v.array(v.object({ event: v.string(), count: v.union(v.number(), v.null()) })),
	handler: async (ctx, args) => {
		const promotionId = ctx.db.normalizeId('promotions', args.promotionId);
		const promotion = promotionId && (await ctx.db.get(promotionId));
		if (!promotionId || !promotion) throw new ConvexError({ code: 'NOT_FOUND' });
		await requirePublisherMember(ctx, promotion.publisherId);
		const delivered = (await sendsOf(ctx, promotionId)).reduce((n, c) => n + c.delivered, 0);
		if (delivered < minimumCohort) return [];
		const counts = await ctx.db
			.query('engagementCounts')
			.withIndex('by_promotion_event', (q) => q.eq('promotionId', promotionId))
			.collect();
		return counts.map(({ event, count }) => ({ event, count: shownCount(count) }));
	}
});
