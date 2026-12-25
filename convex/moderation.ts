import { ConvexError, v, type Infer } from 'convex/values';
import { toAuditLine } from './admin';
import type { Doc, Id } from './_generated/dataModel';
import {
	internalMutation,
	internalQuery,
	mutation,
	query,
	type QueryCtx
} from './_generated/server';
import {
	canModerate,
	moderatorRoles,
	ownBrands,
	requirePublisherMember,
	requireSiteModerator
} from './lib/auth';
import { dayOf, maxCaseReplyLength } from './lib/reportRouting';
import { displayName } from './lib/userSearch';
import { auditAction, caseEscalation, caseStatus } from './schema';

// The Moderator inbox (design 38): a brand's cases, which are the minor reports about its own
// promotions, and what Unicorn Email has already decided. What waits for Unicorn Email is
// `admin.queue`. A brand is told the reason, how many and the day, never who reported or their
// note.

/** The most cases a brand's list shows, newest first. */
const maxCases = 100;
/** The most settled items All brands shows. */
const maxSettled = 50;

const caseEvent = v.union(
	v.object({
		kind: v.literal('reports'),
		/** The start of the day, UTC. */
		at: v.number(),
		reason: v.string(),
		count: v.number()
	}),
	v.object({ kind: v.literal('closed'), at: v.number(), by: v.string(), reply: v.string() }),
	v.object({
		kind: v.literal('escalated'),
		at: v.number(),
		why: caseEscalation,
		by: v.optional(v.string()),
		message: v.optional(v.string())
	}),
	v.object({
		kind: v.literal('decided'),
		at: v.number(),
		outcome: v.union(v.literal('kept'), v.literal('removed'))
	})
);

const caseItem = v.object({
	_id: v.id('reportCases'),
	promotionId: v.id('promotions'),
	title: v.string(),
	/** The promotion's draft, to fix it in the editor; absent when there is none. */
	templateId: v.optional(v.id('templates')),
	status: caseStatus,
	/** Taken down, so readers no longer have it. */
	removed: v.boolean(),
	/**
	 * The day it goes to Unicorn Email by itself, if it's still open. Not the time, which would say
	 * when the first report was made.
	 */
	dueDay: v.number(),
	reasons: v.array(v.object({ reason: v.string(), count: v.number() })),
	events: v.array(caseEvent)
});

async function titleOf(ctx: QueryCtx, promotionId: Id<'promotions'>) {
	const promotion = await ctx.db.get(promotionId);
	const revision = promotion?.currentRevisionId
		? await ctx.db.get(promotion.currentRevisionId)
		: null;
	return revision?.title ?? promotion?.title ?? 'A promotion';
}

async function nameOf(ctx: QueryCtx, userId: Id<'users'> | undefined) {
	const user = userId ? await ctx.db.get(userId) : null;
	// A deleted account's words stay, without a name.
	return user && user.deletedAt === undefined ? displayName(user) : 'A former member';
}

async function toCase(ctx: QueryCtx, found: Doc<'reportCases'>): Promise<Infer<typeof caseItem>> {
	const reports = await ctx.db
		.query('promotionReports')
		.withIndex('by_case', (q) => q.eq('caseId', found._id))
		.collect();
	const reasons = new Map<string, number>();
	const byDay = new Map<string, { kind: 'reports'; at: number; reason: string; count: number }>();
	for (const { reason, _creationTime } of reports) {
		reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
		const at = dayOf(_creationTime);
		const same = byDay.get(`${at} ${reason}`);
		if (same) same.count++;
		else byDay.set(`${at} ${reason}`, { kind: 'reports', at, reason, count: 1 });
	}
	const { closed, escalation, decision } = found;
	const events: Infer<typeof caseEvent>[] = [...byDay.values()];
	if (closed) {
		events.push({
			kind: 'closed',
			at: closed.at,
			by: await nameOf(ctx, closed.by),
			reply: closed.reply
		});
	}
	if (escalation) {
		events.push({
			kind: 'escalated',
			at: escalation.at,
			why: escalation.why,
			by: escalation.why === 'sent' ? await nameOf(ctx, escalation.by) : undefined,
			message: escalation.message
		});
	}
	if (decision) events.push({ kind: 'decided', at: decision.at, outcome: decision.outcome });
	events.sort((a, b) => a.at - b.at);
	const draft = await ctx.db
		.query('templates')
		.withIndex('by_promotion', (q) => q.eq('promotionId', found.promotionId))
		.first();
	const promotion = await ctx.db.get(found.promotionId);
	return {
		_id: found._id,
		promotionId: found.promotionId,
		title: await titleOf(ctx, found.promotionId),
		removed: promotion?.status === 'removed',
		templateId: draft?._id,
		status: found.status,
		dueDay: dayOf(found.dueAt),
		reasons: [...reasons]
			.map(([reason, count]) => ({ reason, count }))
			.sort((a, b) => b.count - a.count),
		events
	};
}

const latest = (item: Infer<typeof caseItem>) => item.events.at(-1)?.at ?? 0;

/** The brand's cases: open ones first, the soonest due on top, then the rest newest first. */
export const cases = query({
	args: { publisherId: v.id('publishers') },
	returns: v.array(caseItem),
	handler: async (ctx, { publisherId }) => {
		await requirePublisherMember(ctx, publisherId, moderatorRoles);
		const found = (
			await Promise.all(
				(['open', 'closed', 'escalated', 'decided'] as const).map((status) =>
					ctx.db
						.query('reportCases')
						.withIndex('by_publisher_status', (q) =>
							q.eq('publisherId', publisherId).eq('status', status)
						)
						.order('desc')
						.take(maxCases)
				)
			)
		).flat();
		const items = await Promise.all(found.map((c) => toCase(ctx, c)));
		return items
			.sort((a, b) => {
				const open = Number(b.status === 'open') - Number(a.status === 'open');
				return open || (a.status === 'open' ? a.dueDay - b.dueDay : latest(b) - latest(a));
			})
			.slice(0, maxCases);
	}
});

/** How many of the brand's cases are open, for the dot on Moderator. 0 for those who can't answer. */
export const waiting = query({
	args: { publisherId: v.id('publishers') },
	returns: v.number(),
	handler: async (ctx, { publisherId }) => {
		const { membership } = await requirePublisherMember(ctx, publisherId);
		if (!canModerate(membership.role)) return 0;
		const open = await ctx.db
			.query('reportCases')
			.withIndex('by_publisher_status', (q) =>
				q.eq('publisherId', publisherId).eq('status', 'open')
			)
			.take(maxCases);
		return open.length;
	}
});

async function caseById(ctx: QueryCtx, caseId: Id<'reportCases'>) {
	const found = await ctx.db.get(caseId);
	if (found === null) throw new ConvexError({ code: 'NOT_FOUND' });
	return found;
}

/** What was written about a case that's still open, trimmed. */
function wordsFor(found: Doc<'reportCases'>, words: string) {
	const text = words.trim();
	if (!text) throw new ConvexError({ code: 'REPLY_REQUIRED' });
	if (text.length > maxCaseReplyLength) throw new ConvexError({ code: 'REPLY_TOO_LONG' });
	// Someone else settled it, or its time ran out.
	if (found.status !== 'open') throw new ConvexError({ code: 'WRONG_STATUS' });
	return text;
}

/** Close a case, saying what was done. The team and Unicorn Email can read it; readers can't. */
export const close = mutation({
	args: { caseId: v.id('reportCases'), reply: v.string() },
	returns: v.null(),
	handler: async (ctx, { caseId, reply }) => {
		const found = await caseById(ctx, caseId);
		const { user } = await requirePublisherMember(ctx, found.publisherId, moderatorRoles);
		const text = wordsFor(found, reply);
		await ctx.db.patch(caseId, {
			status: 'closed',
			closed: { by: user._id, at: Date.now(), reply: text },
			reportsSinceClosed: 0
		});
		return null;
	}
});

/** Send a case to Unicorn Email, with a message. The brand can't take it back. */
export const escalate = mutation({
	args: { caseId: v.id('reportCases'), message: v.string() },
	returns: v.null(),
	handler: async (ctx, { caseId, message }) => {
		const found = await caseById(ctx, caseId);
		const { user } = await requirePublisherMember(ctx, found.publisherId, moderatorRoles);
		const text = wordsFor(found, message);
		await ctx.db.patch(caseId, {
			status: 'escalated',
			escalation: { why: 'sent', at: Date.now(), by: user._id, message: text }
		});
		return null;
	}
});

/** Sends a case nobody closed in time to Unicorn Email. Scheduled when it opened. */
export const escalateOverdue = internalMutation({
	args: { caseId: v.id('reportCases') },
	returns: v.null(),
	handler: async (ctx, { caseId }) => {
		const found = await ctx.db.get(caseId);
		if (found?.status !== 'open') return null;
		await ctx.db.patch(caseId, {
			status: 'escalated',
			escalation: { why: 'overdue', at: Date.now() }
		});
		return null;
	}
});

/** Who to email about a new case, while it's still open: everyone who can answer it. */
export const forEmail = internalQuery({
	args: { caseId: v.id('reportCases') },
	returns: v.union(
		v.null(),
		v.object({
			brand: v.string(),
			title: v.string(),
			reason: v.string(),
			to: v.array(v.object({ userId: v.id('users'), email: v.string() }))
		})
	),
	handler: async (ctx, { caseId }) => {
		const found = await ctx.db.get(caseId);
		if (found?.status !== 'open') return null;
		const publisher = await ctx.db.get(found.publisherId);
		const report = await ctx.db
			.query('promotionReports')
			.withIndex('by_case', (q) => q.eq('caseId', caseId))
			.first();
		if (publisher === null || report === null) return null;
		const members = await ctx.db
			.query('publisherMemberships')
			.withIndex('by_publisher_user', (q) => q.eq('publisherId', found.publisherId))
			.collect();
		const to = [];
		for (const member of members) {
			if (!canModerate(member.role)) continue;
			const user = await ctx.db.get(member.userId);
			if (user?.email) to.push({ userId: user._id, email: user.email });
		}
		return {
			brand: publisher.name,
			title: await titleOf(ctx, found.promotionId),
			reason: report.reason,
			to
		};
	}
});

/** What Unicorn Email's moderators decide about promotions, for the Closed list. */
const decisions = [
	'promotion.kept',
	'promotion.reopened',
	'promotion.removed',
	'promotion.restored',
	'send.approved',
	'send.rejected',
	'send.reopened',
	'update.approved',
	'update.rejected'
] as const;
/** Undoing one of those: it's waiting again, so it isn't settled. */
const undone = ['promotion.reopened', 'send.reopened'];

const settledItem = v.object({
	key: v.string(),
	at: v.number(),
	promotionId: v.optional(v.id('promotions')),
	publisherId: v.id('publishers'),
	publisher: v.string(),
	title: v.string(),
	/** What Unicorn Email did, or `case.closed` for a case the brand closed itself. */
	action: v.union(auditAction, v.literal('case.closed')),
	by: v.string(),
	reason: v.optional(v.string()),
	/** The moderator's private note, or what the brand wrote when it closed the case. */
	note: v.optional(v.string()),
	/** A takedown the caller may put back: see `admin.restore`. */
	canRestore: v.boolean()
});

/**
 * What's settled across all brands, newest first: Unicorn Email's decisions about promotions, and
 * the cases brands closed themselves. Only the latest decision about each thing. A Site Moderator never sees their own brand's.
 */
export const settled = query({
	args: {},
	returns: v.array(settledItem),
	handler: async (ctx) => {
		const moderator = await requireSiteModerator(ctx);
		const own = await ownBrands(ctx, moderator);
		const recent = await ctx.db
			.query('auditEvents')
			.withIndex('by_creation_time')
			.order('desc')
			.filter((q) =>
				q.and(
					q.or(...decisions.map((action) => q.eq(q.field('action'), action))),
					...[...own].map((id) => q.neq(q.field('publisherId'), id))
				)
			)
			.take(maxSettled * 3);
		const seen = new Set<string>();
		const events = recent.filter((event) => {
			const about = `${event.action.split('.')[0]} ${event.promotionId ?? event._id}`;
			if (seen.has(about)) return false;
			seen.add(about);
			return !undone.includes(event.action);
		});
		const canRestore = async (event: Doc<'auditEvents'>) => {
			if (event.action !== 'promotion.removed') return false;
			if (moderator.superAdmin) return true;
			if (event.actorId !== moderator.user._id) return false;
			const appeal = await ctx.db
				.query('appeals')
				.withIndex('by_decision', (q) => q.eq('decisionId', event._id))
				.first();
			return appeal === null;
		};
		const closed = await ctx.db
			.query('reportCases')
			.withIndex('by_status', (q) => q.eq('status', 'closed'))
			.order('desc')
			.filter((q) => q.and(true, ...[...own].map((id) => q.neq(q.field('publisherId'), id))))
			.take(maxSettled);
		const brandName = async (id: Id<'publishers'>) => (await ctx.db.get(id))?.name ?? 'A brand';
		const items: Infer<typeof settledItem>[] = [
			...(await Promise.all(
				events.slice(0, maxSettled).map(async (event) => {
					const line = await toAuditLine(ctx, event);
					return {
						key: event._id,
						at: event._creationTime,
						promotionId: event.promotionId,
						publisherId: event.publisherId,
						publisher: await brandName(event.publisherId),
						title: line.target,
						action: event.action,
						by: line.actor,
						reason: line.reason,
						note: line.note,
						canRestore: await canRestore(event)
					};
				})
			)),
			...(await Promise.all(
				closed.map(async (c) => ({
					key: c._id,
					at: c.closed!.at,
					promotionId: c.promotionId,
					publisherId: c.publisherId,
					publisher: await brandName(c.publisherId),
					title: await titleOf(ctx, c.promotionId),
					action: 'case.closed' as const,
					by: await nameOf(ctx, c.closed!.by),
					note: c.closed!.reply,
					canRestore: false
				}))
			))
		];
		return items.sort((a, b) => b.at - a.at).slice(0, maxSettled);
	}
});
