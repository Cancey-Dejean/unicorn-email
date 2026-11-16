import { ConvexError, v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { isManager, managerRoles, requirePublisherMember } from './lib/auth';
import type { Doc, Id } from './_generated/dataModel';
import { decisionInForce, isDecision, promotionTitle } from './lib/appealDecisions';
import { maxAppealLength, maxStandingActions } from './lib/appeals';
import { appealStatus, publisherStatus } from './schema';

// A publisher's standing (issue 66, design 18 option 2, "Your standing"): whether they can
// publish, every takedown and suspension admins decided about them with its reason (never the
// admin's note), and their appeals. Each decision still in force can be appealed once; an admin
// decides it in the moderation queue (`admin.upholdAppeal`, `admin.reverseAppeal`).

const action = v.object({
	decisionId: v.id('auditEvents'),
	kind: v.union(v.literal('takedown'), v.literal('suspension')),
	/** The promotion's title for a takedown, the publisher's name for a suspension. */
	subject: v.string(),
	reason: v.optional(v.string()),
	decidedAt: v.number(),
	/** Still taken down, or still suspended, by this decision. */
	inForce: v.boolean(),
	appeal: v.union(
		v.object({
			status: appealStatus,
			message: v.string(),
			sentAt: v.number(),
			decidedAt: v.optional(v.number()),
			reply: v.optional(v.string())
		}),
		v.null()
	)
});

/** The publisher's standing. Members only; only an owner or admin can appeal. */
export const standing = query({
	args: { publisherId: v.id('publishers') },
	returns: v.object({
		name: v.string(),
		status: publisherStatus,
		statusReason: v.optional(v.string()),
		canAppeal: v.boolean(),
		/** The most recent `maxStandingActions`, and any older one still in force; newest first. */
		actions: v.array(action),
		/** There were older ones too. */
		more: v.boolean()
	}),
	handler: async (ctx, { publisherId }) => {
		const { membership } = await requirePublisherMember(ctx, publisherId);
		const publisher = (await ctx.db.get(publisherId))!;
		const events = (
			await ctx.db
				.query('auditEvents')
				.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
				.order('desc')
				.collect()
		).filter(isDecision);
		// Newest first, so only the first takedown of each promotion, and the first suspension, can
		// still be in force: one pass, no rereading the history per row. The most recent are shown,
		// and any older one still in force, so it can be appealed.
		const promotions = new Map<Id<'promotions'>, Doc<'promotions'> | null>();
		let suspensionSeen = false;
		const listed: { event: Doc<'auditEvents'>; inForce: boolean }[] = [];
		for (const [index, event] of events.entries()) {
			let inForce = false;
			if (event.action === 'promotion.removed' && event.promotionId) {
				if (!promotions.has(event.promotionId)) {
					const promotion = await ctx.db.get(event.promotionId);
					promotions.set(event.promotionId, promotion);
					inForce = promotion?.status === 'removed';
				}
			} else if (event.action === 'publisher.suspended' && !suspensionSeen) {
				suspensionSeen = true;
				inForce = publisher.status === 'suspended';
			}
			if (index < maxStandingActions || inForce) listed.push({ event, inForce });
		}
		const actions = await Promise.all(
			listed.map(async ({ event, inForce }) => {
				const appeal = await ctx.db
					.query('appeals')
					.withIndex('by_decision', (q) => q.eq('decisionId', event._id))
					.unique();
				const takedown = event.action === 'promotion.removed';
				return {
					decisionId: event._id,
					kind: takedown ? ('takedown' as const) : ('suspension' as const),
					subject: takedown ? await promotionTitle(ctx, event) : publisher.name,
					reason: event.reason,
					decidedAt: event._creationTime,
					inForce,
					appeal: appeal && {
						status: appeal.status,
						message: appeal.message,
						sentAt: appeal._creationTime,
						decidedAt: appeal.decidedAt,
						reply: appeal.reply
					}
				};
			})
		);
		return {
			name: publisher.name,
			status: publisher.status,
			statusReason: publisher.status === 'suspended' ? publisher.statusReason : undefined,
			canAppeal: isManager(membership.role),
			actions,
			more: events.length > listed.length
		};
	}
});

/**
 * Appeal a decision, once, while it's still in force. Owners and admins only. The message is what the admin
 * reads; it can't be changed once sent.
 */
export const appeal = mutation({
	args: { publisherId: v.id('publishers'), decisionId: v.id('auditEvents'), message: v.string() },
	returns: v.null(),
	handler: async (ctx, { publisherId, decisionId, message }) => {
		const { user } = await requirePublisherMember(ctx, publisherId, managerRoles);
		const text = message.trim();
		if (!text || text.length > maxAppealLength) {
			throw new ConvexError({ code: 'INVALID', field: 'message' });
		}
		const decision = await ctx.db.get(decisionId);
		if (decision === null || decision.publisherId !== publisherId || !isDecision(decision)) {
			throw new ConvexError({ code: 'NOT_FOUND' });
		}
		if (!(await decisionInForce(ctx, decision))) throw new ConvexError({ code: 'WRONG_STATUS' });
		const existing = await ctx.db
			.query('appeals')
			.withIndex('by_decision', (q) => q.eq('decisionId', decisionId))
			.unique();
		if (existing) throw new ConvexError({ code: 'ALREADY_APPEALED' });
		await ctx.db.insert('appeals', {
			publisherId,
			decisionId,
			kind: decision.action === 'promotion.removed' ? 'takedown' : 'suspension',
			promotionId: decision.promotionId,
			message: text,
			appealedBy: user._id,
			status: 'waiting'
		});
		return null;
	}
});
