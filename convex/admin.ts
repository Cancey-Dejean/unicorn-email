import { ConvexError, v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { mutation, query, type MutationCtx, type QueryCtx } from './_generated/server';
import { followerCount } from './campaigns';
import { isAdminReason, maxAdminNoteLength } from './lib/adminReasons';
import { requireSuperAdmin } from './lib/auth';
import { auditAction, publisherStatus } from './schema';

// Light admin (issue 53): a SuperAdmin approves, suspends and reinstates publishers. Every
// action is checked against the publisher's current status and writes an audit event with who,
// what, the reason and when. Suspending also calls off the publisher's sends: scheduled ones
// are cancelled and one going out is paused, to be resumed by the publisher once reinstated.

type Ctx = QueryCtx | MutationCtx;

const publisherRow = v.object({
	_id: v.id('publishers'),
	name: v.string(),
	slug: v.string(),
	status: publisherStatus,
	category: v.string(),
	/** When it entered this status: the application for a publisher still waiting. */
	since: v.number(),
	statusReason: v.optional(v.string())
});

const toRow = (publisher: Doc<'publishers'>) => ({
	_id: publisher._id,
	name: publisher.name,
	slug: publisher.slug,
	status: publisher.status,
	category: publisher.category,
	since: publisher.statusChangedAt ?? publisher._creationTime,
	statusReason: publisher.statusReason
});

/** Every publisher, waiting ones first, then by name. */
export const publishers = query({
	args: {},
	returns: v.array(publisherRow),
	handler: async (ctx) => {
		await requireSuperAdmin(ctx);
		const all = await ctx.db.query('publishers').collect();
		return all
			.map(toRow)
			.sort(
				(a, b) =>
					Number(b.status === 'pending') - Number(a.status === 'pending') ||
					a.name.localeCompare(b.name)
			);
	}
});

const auditLine = v.object({
	_id: v.id('auditEvents'),
	_creationTime: v.number(),
	actor: v.string(),
	action: auditAction,
	/** What was acted on: the publisher's name, or the promotion's published title. */
	target: v.string(),
	reason: v.optional(v.string()),
	note: v.optional(v.string())
});

async function actorName(ctx: Ctx, userId: Id<'users'>) {
	const user = await ctx.db.get(userId);
	return user?.name ?? user?.email ?? 'An admin';
}

/** One publisher for the admin: what they applied with, what they publish, and their history. */
export const publisher = query({
	args: { publisherId: v.id('publishers') },
	returns: v.union(
		v.null(),
		v.object({
			...publisherRow.fields,
			description: v.string(),
			website: v.optional(v.string()),
			cadence: v.optional(v.string()),
			followers: v.number(),
			promotions: v.array(
				v.object({
					_id: v.id('promotions'),
					title: v.string(),
					status: v.union(v.literal('active'), v.literal('removed')),
					publishedAt: v.number()
				})
			),
			history: v.array(auditLine)
		})
	),
	handler: async (ctx, { publisherId }) => {
		await requireSuperAdmin(ctx);
		const publisher = await ctx.db.get(publisherId);
		if (publisher === null) return null;

		// Published promotions only, newest first; drafts are the publisher's own business.
		const promotions = [];
		for (const promotion of await ctx.db
			.query('promotions')
			.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
			.collect()) {
			if (promotion.currentRevisionId === undefined) continue;
			const revision = (await ctx.db.get(promotion.currentRevisionId))!;
			promotions.push({
				_id: promotion._id,
				title: revision.title,
				status: promotion.status,
				publishedAt: revision.publishedAt
			});
		}
		promotions.sort((a, b) => b.publishedAt - a.publishedAt);

		const titles = new Map(promotions.map((p) => [p._id, p.title]));
		const history = [];
		for (const event of await ctx.db
			.query('auditEvents')
			.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
			.order('desc')
			.collect()) {
			history.push({
				_id: event._id,
				_creationTime: event._creationTime,
				actor: await actorName(ctx, event.actorId),
				action: event.action,
				target: (event.promotionId && titles.get(event.promotionId)) ?? publisher.name,
				reason: event.reason,
				note: event.note
			});
		}

		return {
			...toRow(publisher),
			description: publisher.description,
			website: publisher.website,
			cadence: publisher.cadence,
			followers: await followerCount(ctx, publisherId),
			promotions,
			history
		};
	}
});

/**
 * The publisher, when it is in one of `from`. Otherwise `NOT_FOUND`, or `WRONG_STATUS` when
 * another admin acted first.
 */
async function publisherIn(
	ctx: MutationCtx,
	publisherId: Id<'publishers'>,
	...from: Doc<'publishers'>['status'][]
) {
	const publisher = await ctx.db.get(publisherId);
	if (publisher === null) throw new ConvexError({ code: 'NOT_FOUND' });
	if (!from.includes(publisher.status)) throw new ConvexError({ code: 'WRONG_STATUS' });
	return publisher;
}

/** Sets the publisher's status and records who did it, and why, in the audit log. */
async function changeStatus(
	ctx: MutationCtx,
	actor: Doc<'users'>,
	publisherId: Id<'publishers'>,
	status: Doc<'publishers'>['status'],
	action: Doc<'auditEvents'>['action'],
	why: { reason?: string; note?: string } = {}
) {
	await ctx.db.patch(publisherId, {
		status,
		statusReason: why.reason,
		statusChangedAt: Date.now()
	});
	await ctx.db.insert('auditEvents', { actorId: actor._id, action, publisherId, ...why });
}

/** Approve a publisher waiting for approval. They can publish from now on. */
export const approve = mutation({
	args: { publisherId: v.id('publishers') },
	returns: v.null(),
	handler: async (ctx, { publisherId }) => {
		const actor = await requireSuperAdmin(ctx);
		await publisherIn(ctx, publisherId, 'pending');
		await changeStatus(ctx, actor, publisherId, 'approved', 'publisher.approved');
		return null;
	}
});

/**
 * Suspend an approved publisher, with one of `adminReasons`; "Other" also needs a note. They can
 * no longer publish, scheduled sends are cancelled and one going out pauses. Promotions already
 * delivered stay in inboxes, and followers are kept.
 */
export const suspend = mutation({
	args: { publisherId: v.id('publishers'), reason: v.string(), note: v.optional(v.string()) },
	returns: v.null(),
	handler: async (ctx, { publisherId, reason, note }) => {
		const actor = await requireSuperAdmin(ctx);
		const trimmed = note?.trim() || undefined;
		if (!isAdminReason(reason)) throw new ConvexError({ code: 'INVALID_REASON' });
		if (reason === 'Other' && trimmed === undefined) {
			throw new ConvexError({ code: 'NOTE_REQUIRED' });
		}
		if (trimmed !== undefined && trimmed.length > maxAdminNoteLength) {
			throw new ConvexError({ code: 'NOTE_TOO_LONG' });
		}
		await publisherIn(ctx, publisherId, 'approved');
		await changeStatus(ctx, actor, publisherId, 'suspended', 'publisher.suspended', {
			reason,
			note: trimmed
		});
		await callOffSends(ctx, publisherId);
		return null;
	}
});

/** Cancels the publisher's scheduled campaigns and pauses the one going out. */
async function callOffSends(ctx: MutationCtx, publisherId: Id<'publishers'>) {
	const now = Date.now();
	for (const campaign of await ctx.db
		.query('campaigns')
		.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
		.collect()) {
		if (campaign.status !== 'scheduled' && campaign.status !== 'publishing') continue;
		const job = (await ctx.db
			.query('deliveryJobs')
			.withIndex('by_campaign', (q) => q.eq('campaignId', campaign._id))
			.unique())!;
		if (campaign.status === 'scheduled') {
			if (campaign.scheduledStart) await ctx.scheduler.cancel(campaign.scheduledStart);
			await ctx.db.patch(campaign._id, {
				status: 'canceled',
				finishedAt: now,
				scheduledStart: undefined
			});
			await ctx.db.patch(job._id, { status: 'canceled', updatedAt: now });
		} else {
			await ctx.db.patch(campaign._id, { status: 'paused' });
			await ctx.db.patch(job._id, { status: 'paused', updatedAt: now });
		}
	}
}

/** Reinstate a suspended publisher. Paused sends wait for the publisher to resume them. */
export const reinstate = mutation({
	args: { publisherId: v.id('publishers') },
	returns: v.null(),
	handler: async (ctx, { publisherId }) => {
		const actor = await requireSuperAdmin(ctx);
		await publisherIn(ctx, publisherId, 'suspended');
		await changeStatus(ctx, actor, publisherId, 'approved', 'publisher.reinstated');
		return null;
	}
});
