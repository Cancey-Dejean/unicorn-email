// Cases (design 38): the minor reports about one promotion, which its brand answers. Every change
// to a case goes through here, so it is open, closed, escalated or decided and nothing else.
import { internal } from '../_generated/api';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { caseLifetimeMs, goesToBrand, reportsAfterClosing } from './reportRouting';

/** The promotion's latest case: a decided one is over, and the next minor report opens another. */
export function latestCase(ctx: QueryCtx | MutationCtx, promotionId: Id<'promotions'>) {
	return ctx.db
		.query('reportCases')
		.withIndex('by_promotion', (q) => q.eq('promotionId', promotionId))
		.order('desc')
		.first();
}

/** The case a new report belongs to, opening one if needed; undefined for Unicorn Email's own. */
export async function caseForReport(
	ctx: MutationCtx,
	report: { promotionId: Id<'promotions'>; publisherId: Id<'publishers'>; reason: string }
): Promise<Id<'reportCases'> | undefined> {
	const { promotionId, publisherId } = report;
	const publisher = await ctx.db.get(publisherId);
	const campaigns = await ctx.db
		.query('campaigns')
		.withIndex('by_promotion', (q) => q.eq('promotionId', promotionId))
		.collect();
	const toBrand = goesToBrand({
		reason: report.reason,
		verified: publisher?.verifiedAt !== undefined,
		active: publisher?.status === 'approved',
		delivered: campaigns.reduce((total, campaign) => total + campaign.delivered, 0)
	});
	if (!toBrand) return undefined;

	const current = await latestCase(ctx, promotionId);
	if (current && current.status !== 'decided') {
		if (current.status === 'closed') {
			const since = (current.reportsSinceClosed ?? 0) + 1;
			await ctx.db.patch(current._id, {
				reportsSinceClosed: since,
				...(since >= reportsAfterClosing
					? { status: 'escalated' as const, escalation: { why: 'more' as const, at: Date.now() } }
					: {})
			});
		}
		return current._id;
	}
	const dueAt = Date.now() + caseLifetimeMs;
	const caseId = await ctx.db.insert('reportCases', {
		promotionId,
		publisherId,
		status: 'open',
		dueAt
	});
	await ctx.scheduler.runAt(dueAt, internal.moderation.escalateOverdue, { caseId });
	await ctx.scheduler.runAfter(0, internal.moderationEmails.sendCaseOpened, { caseId });
	return caseId;
}

/** Unicorn Email decided about the promotion, so its case is over whoever had it. */
export async function decideCase(
	ctx: MutationCtx,
	promotionId: Id<'promotions'>,
	outcome: NonNullable<Doc<'reportCases'>['decision']>['outcome']
) {
	const current = await latestCase(ctx, promotionId);
	if (current === null || current.status === 'decided') return;
	await ctx.db.patch(current._id, {
		status: 'decided',
		decision: { outcome, at: Date.now(), before: current.status }
	});
}

/** That decision was undone: the case is back where it was. */
export async function undecideCase(ctx: MutationCtx, promotionId: Id<'promotions'>) {
	const current = await latestCase(ctx, promotionId);
	if (current?.status !== 'decided' || !current.decision) return;
	const { before } = current.decision;
	// Its time ran out meanwhile, and what would have sent it on has already run.
	const overdue = before === 'open' && current.dueAt <= Date.now();
	await ctx.db.patch(current._id, {
		status: overdue ? 'escalated' : before,
		decision: undefined,
		...(overdue ? { escalation: { why: 'overdue' as const, at: Date.now() } } : {})
	});
}
