import type { Doc } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';

// The decisions behind appeals (issue 66), shared by the publisher's Standing and the admin's
// queue. A decision is the audit event of a takedown or a suspension.

type Ctx = QueryCtx | MutationCtx;

export const isDecision = (event: Doc<'auditEvents'>) =>
	event.action === 'promotion.removed' || event.action === 'publisher.suspended';

/**
 * Whether the decision still holds: its promotion is still taken down, or its publisher still
 * suspended, and no later decision of the same kind replaced it.
 */
export async function decisionInForce(ctx: Ctx, decision: Doc<'auditEvents'>) {
	if (decision.action === 'promotion.removed') {
		const promotion = decision.promotionId ? await ctx.db.get(decision.promotionId) : null;
		if (promotion?.status !== 'removed') return false;
		const later = await ctx.db
			.query('auditEvents')
			.withIndex('by_publisher', (q) => q.eq('publisherId', decision.publisherId))
			.filter((q) =>
				q.and(
					q.eq(q.field('promotionId'), decision.promotionId),
					q.eq(q.field('action'), 'promotion.removed'),
					q.gt(q.field('_creationTime'), decision._creationTime)
				)
			)
			.first();
		return later === null;
	}
	if (decision.action === 'publisher.suspended') {
		const publisher = await ctx.db.get(decision.publisherId);
		if (publisher?.status !== 'suspended') return false;
		const later = await ctx.db
			.query('auditEvents')
			.withIndex('by_publisher', (q) => q.eq('publisherId', decision.publisherId))
			.filter((q) =>
				q.and(
					q.eq(q.field('action'), 'publisher.suspended'),
					q.gt(q.field('_creationTime'), decision._creationTime)
				)
			)
			.first();
		return later === null;
	}
	return false;
}

/** What a takedown was about, as the publisher knows it: the promotion's published title. */
export async function promotionTitle(ctx: Ctx, decision: Doc<'auditEvents'>) {
	const promotion = decision.promotionId ? await ctx.db.get(decision.promotionId) : null;
	const revision = promotion?.currentRevisionId
		? await ctx.db.get(promotion.currentRevisionId)
		: null;
	return revision?.title ?? promotion?.title ?? 'A promotion';
}
