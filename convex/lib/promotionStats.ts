import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';

// Keeps `promotionStats` up to date (issue 67). Only deliveries from a campaign count: test sends
// go to the member who made them.

export type StatsField = 'opened' | 'expanded' | 'favorited' | 'unfollowed';

/** Adds `delta` to one of a promotion's totals, creating its row on first use. */
export async function bump(
	ctx: MutationCtx,
	delivery: Doc<'inboxDeliveries'>,
	field: StatsField,
	delta: 1 | -1
) {
	if (delivery.test || delivery.campaignId === undefined) return;
	const existing = await ctx.db
		.query('promotionStats')
		.withIndex('by_promotion', (q) => q.eq('promotionId', delivery.promotionId))
		.unique();
	if (existing) {
		const { test } = existing;
		// An open of a copy that is testing a subject counts for that subject too (issue 79).
		const subject =
			field === 'opened' && test?.campaignId === delivery.campaignId
				? test.revisionIds.indexOf(delivery.revisionId)
				: -1;
		await ctx.db.patch(existing._id, {
			[field]: Math.max(0, existing[field] + delta),
			...(test && subject >= 0
				? { test: { ...test, opened: test.opened.map((n, i) => (i === subject ? n + delta : n)) } }
				: {})
		});
		return;
	}
	if (delta < 0) return;
	await ctx.db.insert('promotionStats', {
		promotionId: delivery.promotionId,
		publisherId: delivery.publisherId,
		opened: 0,
		expanded: 0,
		favorited: 0,
		unfollowed: 0,
		[field]: 1
	});
}

export type PromotionId = Id<'promotions'>;
