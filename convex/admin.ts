import { paginationOptsValidator, paginationResultValidator } from 'convex/server';
import { ConvexError, v, type Infer } from 'convex/values';
import { internal } from './_generated/api';
import type { Doc, Id, TableNames } from './_generated/dataModel';
import {
	action,
	internalMutation,
	mutation,
	query,
	type MutationCtx,
	type QueryCtx
} from './_generated/server';
import { followerCount } from './campaigns';
import { audienceOf } from './lib/topicCounts';
import { isAdminReason, maxAdminNoteLength } from './lib/adminReasons';
import { maxAppealReplyLength } from './lib/appeals';
import { auditGroup, auditGroups, maxAuditExport, type AuditGroup } from './lib/auditGroups';
import { contentLinkResult, linkExpiry, signedContentLink } from './lib/contentLinks';
import { signedInteractiveLink } from './lib/interactiveLinks';
import {
	ownBrands,
	platformRole,
	refuseOwnBrand,
	requireIdentity,
	requireRecentSiteModerator,
	requireRecentSuperAdmin,
	requireSiteModerator,
	requireSuperAdmin,
	type SiteModerator
} from './lib/auth';
import { sessionTokenClaims } from './lib/clerkSessions';
import { minutesSinceVerified, reverifyAfterMinutes } from './lib/reverification';
import { redactNote } from './lib/redact';
import { decideCase, undecideCase } from './lib/reportCases';
import { caseDays, reportsAfterClosing } from './lib/reportRouting';
import { applyUpdate } from './lib/updates';
import { displayName, searchUsers, soleUserWithEmail } from './lib/userSearch';
import { auditAction, membershipRole, promotionStatus, publisherStatus } from './schema';

// Light admin (issue 53): a SuperAdmin approves, suspends and reinstates publishers. Every
// action is checked against the publisher's current status and writes an audit event with who,
// what, the reason and when. Suspending also calls off the publisher's sends: scheduled ones
// are cancelled and one going out is paused, to be resumed by the publisher once reinstated.
// Taking down a promotion (issue 54) is one status change, so it hides every delivery and the
// public pages at once; nothing is deleted, and restoring brings it all back.
// Site Moderators (design 38) decide about promotions too, for every brand but their own: the
// functions that call `requireSiteModerator`. Everything else here is for SuperAdmins.

type Ctx = QueryCtx | MutationCtx;

const publisherRow = v.object({
	_id: v.id('publishers'),
	name: v.string(),
	slug: v.string(),
	status: publisherStatus,
	category: v.string(),
	/** When it entered this status: the application for a publisher still waiting. */
	since: v.number(),
	statusReason: v.optional(v.string()),
	/** Verified (issue 64): their sends go out without review. */
	verified: v.boolean()
});

const toRow = (publisher: Doc<'publishers'>) => ({
	_id: publisher._id,
	name: publisher.name,
	slug: publisher.slug,
	status: publisher.status,
	category: publisher.category,
	since: publisher.statusChangedAt ?? publisher._creationTime,
	statusReason: publisher.statusReason,
	verified: publisher.verifiedAt !== undefined
});

/** The trimmed note, once the reason is one of `adminReasons` and "Other" has a note. */
function checkedNote(reason: string, note: string | undefined) {
	const trimmed = note?.trim() || undefined;
	if (!isAdminReason(reason)) throw new ConvexError({ code: 'INVALID_REASON' });
	if (reason === 'Other' && trimmed === undefined) {
		throw new ConvexError({ code: 'NOTE_REQUIRED' });
	}
	if (trimmed !== undefined && trimmed.length > maxAdminNoteLength) {
		throw new ConvexError({ code: 'NOTE_TOO_LONG' });
	}
	return trimmed;
}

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
	/** The admin's note, with contact details and long numbers taken out. */
	note: v.optional(v.string())
});

/** Reads documents by ID, each only once however often it's asked for. */
function readOnce(ctx: Ctx) {
	const reads = new Map<string, Promise<unknown>>();
	return <T extends TableNames>(id: Id<T>) => {
		const read = reads.get(id) ?? ctx.db.get(id);
		reads.set(id, read);
		return read as Promise<Doc<T> | null>;
	};
}

/**
 * An event as a line of the log, with what is sensitive left out (issue 55): the actor by name
 * and never by email, no IDs beyond the event's own, and the note redacted. Pass one `readOnce`
 * for many events about the same things.
 */
export async function toAuditLine(
	ctx: Ctx,
	event: Doc<'auditEvents'>,
	get = readOnce(ctx)
): Promise<Infer<typeof auditLine>> {
	const [actor, promotion, publisher] = await Promise.all([
		get(event.actorId),
		event.promotionId ? get(event.promotionId) : null,
		get(event.publisherId)
	]);
	const revision = promotion?.currentRevisionId ? await get(promotion.currentRevisionId) : null;
	return {
		_id: event._id,
		_creationTime: event._creationTime,
		actor: actor?.name ?? 'An admin',
		action: event.action,
		target: revision?.title ?? promotion?.title ?? publisher!.name,
		reason: event.reason,
		note: event.note && redactNote(event.note)
	};
}

/** Audit events newest first, narrowed to one group of actions and to those since a time. */
function auditEvents(ctx: Ctx, group: AuditGroup | undefined, since: number | undefined) {
	const ordered = ctx.db
		.query('auditEvents')
		.withIndex('by_creation_time', (q) => (since === undefined ? q : q.gte('_creationTime', since)))
		.order('desc');
	if (group === undefined) return ordered;
	const actions: readonly string[] = auditGroups[group];
	return ordered.filter((q) => q.or(...actions.map((action) => q.eq(q.field('action'), action))));
}

const auditFilters = { group: v.optional(auditGroup), since: v.optional(v.number()) };

/**
 * Every admin action, newest first, a page at a time; `group` and `since` narrow it (issue 65).
 * Read-only: nothing here changes it.
 */
export const auditLog = query({
	args: { paginationOpts: paginationOptsValidator, ...auditFilters },
	returns: paginationResultValidator(auditLine),
	handler: async (ctx, { paginationOpts, group, since }) => {
		await requireSuperAdmin(ctx);
		const page = await auditEvents(ctx, group, since).paginate(paginationOpts);
		return {
			...page,
			page: await Promise.all(page.page.map((event) => toAuditLine(ctx, event)))
		};
	}
});

/**
 * The filtered log for Export (issue 65), newest first: at most `maxAuditExport` lines, with
 * `more` when older ones were left out.
 */
export const auditExport = query({
	args: auditFilters,
	returns: v.object({ lines: v.array(auditLine), more: v.boolean() }),
	handler: async (ctx, { group, since }) => {
		await requireSuperAdmin(ctx);
		const events = await auditEvents(ctx, group, since).take(maxAuditExport + 1);
		return {
			lines: await Promise.all(
				events.slice(0, maxAuditExport).map((event) => toAuditLine(ctx, event))
			),
			more: events.length > maxAuditExport
		};
	}
});

/**
 * Confirms the admin proved it's them recently in this session (issue 65), from Clerk's Backend
 * API, and records it for the privileged actions to check. `verified` false means it's been too
 * long: the browser shows Clerk's "confirm it's you" prompt, then calls this again.
 */
export const reverify = action({
	args: {},
	returns: v.object({ verified: v.boolean() }),
	handler: async (ctx): Promise<{ verified: boolean }> => {
		const identity = await requireIdentity(ctx);
		const sid = identity.sid;
		if (typeof sid !== 'string') return { verified: false };
		const claims = await sessionTokenClaims(sid);
		// The session must be the caller's own.
		if (claims === null || claims.sub !== identity.subject) return { verified: false };
		const minutes = minutesSinceVerified(claims.fva);
		if (minutes === null || minutes > reverifyAfterMinutes) return { verified: false };
		await ctx.runMutation(internal.admin.recordReverification, {
			sid,
			verifiedAt: Date.now() - minutes * 60_000
		});
		return { verified: true };
	}
});

/** Records a confirmation for the caller's session. SuperAdmins and Site Moderators only. */
export const recordReverification = internalMutation({
	args: { sid: v.string(), verifiedAt: v.number() },
	returns: v.null(),
	handler: async (ctx, { sid, verifiedAt }) => {
		const { user } = await requireSiteModerator(ctx);
		const existing = await ctx.db
			.query('adminReverifications')
			.withIndex('by_sid', (q) => q.eq('sid', sid))
			.unique();
		if (existing) await ctx.db.patch(existing._id, { userId: user._id, verifiedAt });
		else await ctx.db.insert('adminReverifications', { userId: user._id, sid, verifiedAt });
		return null;
	}
});

// Appeals (issue 66): an admin decides a publisher's appeal of a takedown or suspension from the
// moderation queue. Upholding keeps the decision, with a reply the publisher sees; reversing
// restores the promotion or reinstates the publisher. When another SuperAdmin exists, the admin
// who made the decision can't decide its appeal.

/**
 * A restore or reinstate made some other way (the Publishers page, or Undo) answers a waiting
 * appeal of that decision too: it's reversed, by whoever acted.
 */
async function settleWaitingAppeals(
	ctx: MutationCtx,
	actor: Doc<'users'>,
	about: {
		publisherId: Id<'publishers'>;
		kind: 'takedown' | 'suspension';
		promotionId?: Id<'promotions'>;
	}
) {
	const waiting = await ctx.db
		.query('appeals')
		.withIndex('by_publisher', (q) => q.eq('publisherId', about.publisherId))
		.filter((q) =>
			q.and(
				q.eq(q.field('status'), 'waiting'),
				q.eq(q.field('kind'), about.kind),
				q.eq(q.field('promotionId'), about.promotionId)
			)
		)
		.collect();
	for (const appeal of waiting) {
		await ctx.db.patch(appeal._id, {
			status: 'reversed',
			decidedBy: actor._id,
			decidedAt: Date.now()
		});
		await ctx.db.insert('auditEvents', {
			actorId: actor._id,
			action: 'appeal.reversed',
			publisherId: appeal.publisherId,
			promotionId: appeal.promotionId
		});
	}
}

/** A waiting appeal and its decision, for an admin allowed to decide it. */
async function appealToDecide(ctx: MutationCtx, actor: Doc<'users'>, appealId: Id<'appeals'>) {
	const appeal = await ctx.db.get(appealId);
	if (appeal === null) throw new ConvexError({ code: 'NOT_FOUND' });
	if (appeal.status !== 'waiting') throw new ConvexError({ code: 'WRONG_STATUS' });
	const decision = (await ctx.db.get(appeal.decisionId))!;
	if (decision.actorId === actor._id && (await superAdminIds(ctx)).size > 1) {
		throw new ConvexError({ code: 'SAME_ADMIN' });
	}
	return appeal;
}

/** Uphold: the decision stands. The publisher sees `reply`. */
export const upholdAppeal = mutation({
	args: { appealId: v.id('appeals'), reply: v.string() },
	returns: v.null(),
	handler: async (ctx, { appealId, reply }) => {
		const actor = await requireRecentSuperAdmin(ctx);
		const text = reply.trim();
		if (!text || text.length > maxAppealReplyLength) {
			throw new ConvexError({ code: 'INVALID', field: 'reply' });
		}
		const appeal = await appealToDecide(ctx, actor, appealId);
		await ctx.db.patch(appealId, {
			status: 'upheld',
			decidedBy: actor._id,
			decidedAt: Date.now(),
			reply: text
		});
		await ctx.db.insert('auditEvents', {
			actorId: actor._id,
			action: 'appeal.upheld',
			publisherId: appeal.publisherId,
			promotionId: appeal.promotionId,
			reason: text
		});
		return null;
	}
});

/** Reverse: the promotion is restored, or the publisher reinstated, as their buttons would. */
export const reverseAppeal = mutation({
	args: { appealId: v.id('appeals') },
	returns: v.null(),
	handler: async (ctx, { appealId }) => {
		const actor = await requireRecentSuperAdmin(ctx);
		const appeal = await appealToDecide(ctx, actor, appealId);
		// Each settles this appeal as reversed, and records it.
		if (appeal.kind === 'takedown') await restorePromotion(ctx, actor, appeal.promotionId!);
		else await reinstatePublisher(ctx, actor, appeal.publisherId);
		return null;
	}
});

// User lookup (issue 65, design 17 option 2): find a user and read what they belong to and do.
// Read only. Which brands someone follows and what they reported stay private: only counts.

const userRow = v.object({
	_id: v.id('users'),
	name: v.string(),
	email: v.optional(v.string()),
	joinedAt: v.number(),
	superAdmin: v.boolean(),
	/** Design 38. A SuperAdmin decides about promotions without it. */
	siteModerator: v.boolean()
});

async function roleIds(ctx: Ctx) {
	const roles = await ctx.db.query('platformRoles').collect();
	const holding = (role: Doc<'platformRoles'>['role']) =>
		new Set(roles.filter((r) => r.role === role).map((r) => r.userId));
	return { admins: holding('superadmin'), moderators: holding('moderator') };
}
const superAdminIds = async (ctx: Ctx) => (await roleIds(ctx)).admins;

const toUserRow = (
	user: Doc<'users'>,
	{ admins, moderators }: Awaited<ReturnType<typeof roleIds>>
): Infer<typeof userRow> => ({
	_id: user._id,
	name: displayName(user),
	email: user.email,
	joinedAt: user._creationTime,
	superAdmin: admins.has(user._id),
	siteModerator: moderators.has(user._id) && !admins.has(user._id)
});

/**
 * Users whose name or email has a word starting with each word of `search`, by name; everyone
 * when it's empty. Deleted accounts are left out. At most `maxUserResults`, with `more` when there
 * may be others. Uses indexes, so it works however many users there are (issue 80).
 */
export const users = query({
	args: { search: v.optional(v.string()) },
	returns: v.object({ users: v.array(userRow), more: v.boolean() }),
	handler: async (ctx, { search }) => {
		await requireSuperAdmin(ctx);
		const roles = await roleIds(ctx);
		const { users, more } = await searchUsers(ctx, search);
		return { users: users.map((u) => toUserRow(u, roles)), more };
	}
});

/**
 * One user, read only: the publishers they belong to, how many brands they follow and how many
 * reports they made (counts only), and what they did as an admin, newest first.
 */
export const user = query({
	args: { userId: v.id('users') },
	returns: v.union(
		v.object({
			...userRow.fields,
			memberships: v.array(
				v.object({
					publisherId: v.id('publishers'),
					name: v.string(),
					role: membershipRole
				})
			),
			follows: v.number(),
			reportsMade: v.number(),
			/** The last time they were made a Site Moderator or stopped being one. */
			moderatorSince: v.union(
				v.null(),
				v.object({ granted: v.boolean(), at: v.number(), by: v.string() })
			),
			history: v.array(auditLine)
		}),
		v.null()
	),
	handler: async (ctx, { userId }) => {
		await requireSuperAdmin(ctx);
		const found = await ctx.db.get(userId);
		if (found === null || found.deletedAt !== undefined) return null;
		const memberships = await ctx.db
			.query('publisherMemberships')
			.withIndex('by_user', (q) => q.eq('userId', userId))
			.collect();
		const follows = await ctx.db
			.query('subscriptions')
			.withIndex('by_subscriber_revoked', (q) =>
				q.eq('subscriberId', userId).eq('revokedAt', undefined)
			)
			.collect();
		const reports = await ctx.db
			.query('promotionReports')
			.withIndex('by_reporter', (q) => q.eq('reporterId', userId))
			.collect();
		const history = await ctx.db
			.query('auditEvents')
			.withIndex('by_actor', (q) => q.eq('actorId', userId))
			.order('desc')
			.take(50);
		const change = await ctx.db
			.query('platformRoleEvents')
			.withIndex('by_user', (q) => q.eq('userId', userId))
			.order('desc')
			.first();
		const changedBy = change && (await ctx.db.get(change.actorId));
		return {
			...toUserRow(found, await roleIds(ctx)),
			memberships: (
				await Promise.all(
					memberships.map(async (m) => {
						const publisher = await ctx.db.get(m.publisherId);
						return publisher && { publisherId: publisher._id, name: publisher.name, role: m.role };
					})
				)
			)
				.filter((m) => m !== null)
				.sort((a, b) => a.name.localeCompare(b.name)),
			follows: follows.length,
			reportsMade: reports.length,
			moderatorSince: change && {
				granted: change.granted,
				at: change._creationTime,
				by: changedBy ? displayName(changedBy) : 'An admin'
			},
			history: await Promise.all(history.map((event) => toAuditLine(ctx, event)))
		};
	}
});

/**
 * Make someone a Site Moderator, or take it away (design 38). SuperAdmins only, who can't be made
 * one: they already do all a Site Moderator does.
 */
export const setSiteModerator = mutation({
	args: { userId: v.id('users'), on: v.boolean() },
	returns: v.null(),
	handler: async (ctx, { userId, on }) => {
		const actor = await requireRecentSuperAdmin(ctx);
		const user = await ctx.db.get(userId);
		if (user === null || user.deletedAt !== undefined) throw new ConvexError({ code: 'NOT_FOUND' });
		const role = await platformRole(ctx, userId);
		if (role === 'superadmin') throw new ConvexError({ code: 'ALREADY_ADMIN' });
		if (on === (role === 'moderator')) return null;
		if (on) {
			await ctx.db.insert('platformRoles', { userId, role: 'moderator' });
		} else {
			for (const row of await ctx.db
				.query('platformRoles')
				.withIndex('by_user', (q) => q.eq('userId', userId))
				.collect()) {
				await ctx.db.delete(row._id);
			}
		}
		await ctx.db.insert('platformRoleEvents', {
			actorId: actor._id,
			userId,
			role: 'moderator',
			granted: on
		});
		return null;
	}
});

/** How many subscribers have reported the promotion. */
async function reportCount(ctx: Ctx, promotionId: Id<'promotions'>) {
	const reports = await ctx.db
		.query('promotionReports')
		.withIndex('by_promotion_reporter', (q) => q.eq('promotionId', promotionId))
		.collect();
	return reports.length;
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
					status: promotionStatus,
					publishedAt: v.number(),
					reports: v.number()
				})
			),
			history: v.array(auditLine)
		})
	),
	handler: async (ctx, { publisherId }) => {
		await requireSuperAdmin(ctx);
		const publisher = await ctx.db.get(publisherId);
		if (publisher === null) return null;

		// A busy brand has hundreds of promotions and events, and this runs again after each change
		// to them, so it reads them together and each only once.
		const get = readOnce(ctx);
		const [all, events, followers] = await Promise.all([
			ctx.db
				.query('promotions')
				.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
				.collect(),
			ctx.db
				.query('auditEvents')
				.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
				.order('desc')
				.collect(),
			followerCount(ctx, publisherId)
		]);
		const [published, history] = await Promise.all([
			Promise.all(
				all.map(async ({ _id, status, currentRevisionId }) => {
					// Drafts are the publisher's own business.
					if (currentRevisionId === undefined) return null;
					const [revision, reports] = await Promise.all([
						get(currentRevisionId),
						reportCount(ctx, _id)
					]);
					const { title, publishedAt } = revision!;
					return { _id, title, status, publishedAt, reports };
				})
			),
			Promise.all(events.map((event) => toAuditLine(ctx, event, get)))
		]);
		const promotions = published
			.filter((promotion) => promotion !== null)
			.sort((a, b) => b.publishedAt - a.publishedAt);

		return {
			...toRow(publisher),
			description: publisher.description,
			website: publisher.website,
			cadence: publisher.cadence,
			followers,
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

/** Makes whoever applied in the app the publisher's owner, which is what opens the studio. */
async function admitApplicant(ctx: MutationCtx, publisher: Doc<'publishers'>) {
	if (publisher.appliedBy === undefined) return;
	const applicant = await ctx.db.get(publisher.appliedBy);
	if (applicant === null || applicant.deletedAt !== undefined) return;
	const member = await ctx.db
		.query('publisherMemberships')
		.withIndex('by_publisher_user', (q) =>
			q.eq('publisherId', publisher._id).eq('userId', applicant._id)
		)
		.first();
	if (member === null) {
		await ctx.db.insert('publisherMemberships', {
			publisherId: publisher._id,
			userId: applicant._id,
			role: 'owner'
		});
	}
}

/** Approve a publisher waiting for approval. They can publish from now on. */
export const approve = mutation({
	args: { publisherId: v.id('publishers') },
	returns: v.null(),
	handler: async (ctx, { publisherId }) => {
		const actor = await requireRecentSuperAdmin(ctx);
		const publisher = await publisherIn(ctx, publisherId, 'pending');
		await changeStatus(ctx, actor, publisherId, 'approved', 'publisher.approved');
		await admitApplicant(ctx, publisher);
		return null;
	}
});

/**
 * Decline an application, with one of `adminReasons`; "Other" also needs a note. The applicant
 * sees the reason, never the note, and can apply again. It reads as suspended from here on, so
 * reinstating it later approves it.
 */
export const decline = mutation({
	args: { publisherId: v.id('publishers'), reason: v.string(), note: v.optional(v.string()) },
	returns: v.null(),
	handler: async (ctx, { publisherId, reason, note }) => {
		const actor = await requireRecentSuperAdmin(ctx);
		const trimmed = checkedNote(reason, note);
		await publisherIn(ctx, publisherId, 'pending');
		await changeStatus(ctx, actor, publisherId, 'suspended', 'publisher.declined', {
			reason,
			note: trimmed
		});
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
		const actor = await requireRecentSuperAdmin(ctx);
		const trimmed = checkedNote(reason, note);
		await publisherIn(ctx, publisherId, 'approved');
		await changeStatus(ctx, actor, publisherId, 'suspended', 'publisher.suspended', {
			reason,
			note: trimmed
		});
		await callOffSends(
			ctx,
			await ctx.db
				.query('campaigns')
				.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
				.collect()
		);
		return null;
	}
});

/** Cancels those of the campaigns that are scheduled or held, and pauses those going out. */
async function callOffSends(ctx: MutationCtx, campaigns: Doc<'campaigns'>[]) {
	const now = Date.now();
	for (const campaign of campaigns) {
		// An update still waiting for review goes the same way (design 37).
		if (campaign.pendingUpdate) await ctx.db.patch(campaign._id, { pendingUpdate: undefined });
		if (campaign.status === 'review') {
			// A send still waiting for review is simply called off.
			await ctx.db.patch(campaign._id, { status: 'canceled', finishedAt: now });
			continue;
		}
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

/**
 * Makes the first SuperAdmin of a new deployment (issue 59), which the seed refuses to do in
 * production. Internal, so it takes the deploy key to run, and it refuses once there is one. The
 * person signs in once first, for their `users` row. See docs/production.md.
 */
export const makeFirstSuperAdmin = internalMutation({
	args: { email: v.string() },
	returns: v.null(),
	handler: async (ctx, { email }) => {
		if ((await superAdminIds(ctx)).size > 0) {
			throw new ConvexError({ code: 'ALREADY_SET_UP' });
		}
		const user = await soleUserWithEmail(ctx, email);
		if (user === null) throw new ConvexError({ code: 'NOT_FOUND' });
		// A Site Moderator's row becomes the SuperAdmin's, so nobody has two.
		const moderator = await ctx.db
			.query('platformRoles')
			.withIndex('by_user', (q) => q.eq('userId', user._id))
			.first();
		if (moderator) await ctx.db.patch(moderator._id, { role: 'superadmin' });
		else await ctx.db.insert('platformRoles', { userId: user._id, role: 'superadmin' });
		return null;
	}
});

/** Reinstate a suspended publisher. Paused sends wait for the publisher to resume them. */
/** Reinstates a suspended publisher; a waiting appeal of the suspension is settled as reversed. */
async function reinstatePublisher(
	ctx: MutationCtx,
	actor: Doc<'users'>,
	publisherId: Id<'publishers'>
) {
	const publisher = await publisherIn(ctx, publisherId, 'suspended');
	await changeStatus(ctx, actor, publisherId, 'approved', 'publisher.reinstated');
	await admitApplicant(ctx, publisher);
	await settleWaitingAppeals(ctx, actor, { publisherId, kind: 'suspension' });
}

export const reinstate = mutation({
	args: { publisherId: v.id('publishers') },
	returns: v.null(),
	handler: async (ctx, { publisherId }) => {
		const actor = await requireRecentSuperAdmin(ctx);
		await reinstatePublisher(ctx, actor, publisherId);
		return null;
	}
});

/**
 * The published promotion, when it is in `from`. Otherwise `NOT_FOUND`, or `WRONG_STATUS` when
 * another admin acted first.
 */
async function promotionIn(
	ctx: MutationCtx,
	promotionId: Id<'promotions'>,
	from: Doc<'promotions'>['status']
) {
	const promotion = await ctx.db.get(promotionId);
	// Drafts are the publisher's own business.
	if (promotion === null || promotion.currentRevisionId === undefined) {
		throw new ConvexError({ code: 'NOT_FOUND' });
	}
	if (promotion.status !== from) throw new ConvexError({ code: 'WRONG_STATUS' });
	return promotion;
}

/** One published promotion for the admin, with its content, to decide a takedown on. */
export const promotion = query({
	args: { promotionId: v.id('promotions') },
	returns: v.union(
		v.null(),
		v.object({
			_id: v.id('promotions'),
			title: v.string(),
			publisher: v.string(),
			status: promotionStatus,
			statusReason: v.optional(v.string()),
			publishedAt: v.number(),
			delivered: v.number(),
			reports: v.number(),
			html: v.string(),
			css: v.string()
		})
	),
	handler: async (ctx, { promotionId }) => {
		const moderator = await requireSiteModerator(ctx);
		const promotion = await ctx.db.get(promotionId);
		if (promotion === null || promotion.currentRevisionId === undefined) return null;
		await refuseOwnBrand(ctx, moderator, promotion.publisherId);
		const revision = (await ctx.db.get(promotion.currentRevisionId))!;
		const artifact = (await ctx.db.get(revision.artifactId))!;
		const publisher = (await ctx.db.get(promotion.publisherId))!;
		const campaigns = await ctx.db
			.query('campaigns')
			.withIndex('by_promotion', (q) => q.eq('promotionId', promotionId))
			.collect();
		return {
			_id: promotion._id,
			title: revision.title,
			publisher: publisher.name,
			status: promotion.status,
			statusReason: promotion.statusReason,
			publishedAt: revision.publishedAt,
			delivered: campaigns.reduce((total, campaign) => total + campaign.delivered, 0),
			reports: await reportCount(ctx, promotionId),
			html: artifact.html,
			css: artifact.css
		};
	}
});

/**
 * A signed link to the promotion's current revision on the content origin (issue 62), for
 * `window`, the hour on the admin's device (see `linkExpiry`). Null for a promotion taken down,
 * which the content origin no longer serves: the sheet then shows it in place, from `promotion`.
 */
export const contentLink = query({
	args: { promotionId: v.id('promotions'), window: v.number() },
	returns: contentLinkResult,
	handler: async (ctx, { promotionId, window }) => {
		const moderator = await requireSiteModerator(ctx);
		const expires = linkExpiry(window, Date.now());
		const promotion = await ctx.db.get(promotionId);
		if (expires === null || promotion === null || promotion.status === 'removed') return null;
		await refuseOwnBrand(ctx, moderator, promotion.publisherId);
		if (promotion.currentRevisionId === undefined) return null;
		const revision = await ctx.db.get(promotion.currentRevisionId);
		if (revision === null) return null;
		return signedContentLink(ctx, { promotionId, artifactId: revision.artifactId, expires });
	}
});

/**
 * A signed link to the promotion's current revision's interactive version on the frames server
 * (ADR-004, issue 76), by the same rules as `contentLink`. Null when there's none to show
 * (`signedInteractiveLink` says when); the sheet then shows the static version.
 */
export const interactiveLink = query({
	args: { promotionId: v.id('promotions'), window: v.number() },
	returns: contentLinkResult,
	handler: async (ctx, { promotionId, window }) => {
		const moderator = await requireSiteModerator(ctx);
		const expires = linkExpiry(window, Date.now());
		const promotion = await ctx.db.get(promotionId);
		if (expires === null || promotion === null || promotion.status === 'removed') return null;
		await refuseOwnBrand(ctx, moderator, promotion.publisherId);
		if (promotion.currentRevisionId === undefined) return null;
		const revision = await ctx.db.get(promotion.currentRevisionId);
		if (revision === null) return null;
		return signedInteractiveLink(ctx, { promotionId, revision, expires });
	}
});

/**
 * Take down a published promotion, with one of `adminReasons`; "Other" also needs a note. Every
 * recipient loses it at once and it leaves the public pages (`inbox.ts`, `brands.ts` read this
 * status), but deliveries and revisions are kept. A scheduled send of it is cancelled and one
 * going out pauses, so nothing more goes out; the publisher can't resume it while it is down.
 */
export const takeDown = mutation({
	args: { promotionId: v.id('promotions'), reason: v.string(), note: v.optional(v.string()) },
	returns: v.null(),
	handler: async (ctx, { promotionId, reason, note }) => {
		const moderator = await requireRecentSiteModerator(ctx);
		const actor = moderator.user;
		const trimmed = checkedNote(reason, note);
		const promotion = await promotionIn(ctx, promotionId, 'active');
		await refuseOwnBrand(ctx, moderator, promotion.publisherId);
		await ctx.db.patch(promotionId, {
			status: 'removed',
			statusReason: reason,
			statusChangedAt: Date.now()
		});
		await ctx.db.insert('auditEvents', {
			actorId: actor._id,
			action: 'promotion.removed',
			publisherId: promotion.publisherId,
			promotionId,
			reason,
			note: trimmed
		});
		await decideCase(ctx, promotionId, 'removed');
		await callOffSends(
			ctx,
			await ctx.db
				.query('campaigns')
				.withIndex('by_promotion', (q) => q.eq('promotionId', promotionId))
				.collect()
		);
		return null;
	}
});

/**
 * Restore a taken-down promotion: it is back in every inbox, with each reader's flags as they
 * were. A cancelled send stays cancelled; a paused one waits for the publisher's Resume.
 */
/** Restores a taken-down promotion; a waiting appeal of the takedown is settled as reversed. */
async function restorePromotion(
	ctx: MutationCtx,
	actor: Doc<'users'>,
	promotionId: Id<'promotions'>
) {
	const promotion = await promotionIn(ctx, promotionId, 'removed');
	await ctx.db.patch(promotionId, {
		status: 'active',
		statusReason: undefined,
		statusChangedAt: Date.now()
	});
	await ctx.db.insert('auditEvents', {
		actorId: actor._id,
		action: 'promotion.restored',
		publisherId: promotion.publisherId,
		promotionId
	});
	await undecideCase(ctx, promotionId);
	await settleWaitingAppeals(ctx, actor, {
		publisherId: promotion.publisherId,
		kind: 'takedown',
		promotionId
	});
}

/**
 * A Site Moderator may only put back what they took down themselves, and not once the brand has
 * appealed: a SuperAdmin decides that (design 38).
 */
async function refuseOthersTakedown(
	ctx: MutationCtx,
	moderator: SiteModerator,
	promotionId: Id<'promotions'>
) {
	const promotion = await promotionIn(ctx, promotionId, 'removed');
	await refuseOwnBrand(ctx, moderator, promotion.publisherId);
	const takedown = await ctx.db
		.query('auditEvents')
		.withIndex('by_publisher', (q) => q.eq('publisherId', promotion.publisherId))
		.order('desc')
		.filter((q) =>
			q.and(q.eq(q.field('promotionId'), promotionId), q.eq(q.field('action'), 'promotion.removed'))
		)
		.first();
	if (takedown?.actorId !== moderator.user._id) throw new ConvexError({ code: 'NOT_YOURS' });
	const appeal = await ctx.db
		.query('appeals')
		.withIndex('by_decision', (q) => q.eq('decisionId', takedown._id))
		.first();
	if (appeal !== null) throw new ConvexError({ code: 'APPEALED' });
}

export const restore = mutation({
	args: { promotionId: v.id('promotions') },
	returns: v.null(),
	handler: async (ctx, { promotionId }) => {
		const moderator = await requireRecentSiteModerator(ctx);
		if (!moderator.superAdmin) await refuseOthersTakedown(ctx, moderator, promotionId);
		await restorePromotion(ctx, moderator.user, promotionId);
		return null;
	}
});

/**
 * Verify a publisher (issue 64): their sends go out without review from now on. Sends already
 * waiting stay in the queue for a decision.
 */
export const verify = mutation({
	args: { publisherId: v.id('publishers') },
	returns: v.null(),
	handler: async (ctx, { publisherId }) => {
		const actor = await requireRecentSuperAdmin(ctx);
		const publisher = await publisherIn(ctx, publisherId, 'approved');
		if (publisher.verifiedAt !== undefined) return null;
		const now = Date.now();
		await ctx.db.patch(publisherId, { verifiedAt: now });
		// A request to be verified (issue 65), found or not, is settled by verifying.
		const request = await verificationRequest(ctx, publisherId);
		if (request) {
			await ctx.db.patch(request._id, { status: 'verified', decidedAt: now, reason: undefined });
		}
		await ctx.db.insert('auditEvents', {
			actorId: actor._id,
			action: 'publisher.verified',
			publisherId
		});
		return null;
	}
});

/** Take a publisher's verification away: their sends are held for review again. */
export const unverify = mutation({
	args: { publisherId: v.id('publishers') },
	returns: v.null(),
	handler: async (ctx, { publisherId }) => {
		const actor = await requireRecentSuperAdmin(ctx);
		const publisher = await publisherIn(ctx, publisherId, 'approved', 'suspended');
		if (publisher.verifiedAt === undefined) return null;
		await ctx.db.patch(publisherId, { verifiedAt: undefined });
		// They can ask to be verified again, from the start.
		const request = await verificationRequest(ctx, publisherId);
		if (request) await ctx.db.delete(request._id);
		await ctx.db.insert('auditEvents', {
			actorId: actor._id,
			action: 'publisher.unverified',
			publisherId
		});
		return null;
	}
});

async function verificationRequest(ctx: Ctx, publisherId: Id<'publishers'>) {
	return await ctx.db
		.query('publisherVerifications')
		.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
		.unique();
}

/**
 * Decline a request to be verified (issue 65) whose proof was found. The publisher sees the
 * reason, never the note, and can ask again.
 */
export const declineVerification = mutation({
	args: { publisherId: v.id('publishers'), reason: v.string(), note: v.optional(v.string()) },
	returns: v.null(),
	handler: async (ctx, { publisherId, reason, note }) => {
		const actor = await requireRecentSuperAdmin(ctx);
		const trimmed = checkedNote(reason, note);
		const request = await verificationRequest(ctx, publisherId);
		if (request === null || request.status !== 'found') {
			throw new ConvexError({ code: 'WRONG_STATUS' });
		}
		await ctx.db.patch(request._id, { status: 'declined', decidedAt: Date.now(), reason });
		await ctx.db.insert('auditEvents', {
			actorId: actor._id,
			action: 'verification.declined',
			publisherId,
			reason,
			note: trimmed === undefined ? undefined : redactNote(trimmed)
		});
		return null;
	}
});

/** A campaign waiting for review, or `WRONG_STATUS`. */
async function heldSend(ctx: MutationCtx, campaignId: Id<'campaigns'>) {
	const campaign = await ctx.db.get(campaignId);
	if (campaign === null) throw new ConvexError({ code: 'NOT_FOUND' });
	if (campaign.status !== 'review') throw new ConvexError({ code: 'WRONG_STATUS' });
	return campaign;
}

/**
 * Approve a send held for review (issue 64): it starts now, or at its scheduled time if that is
 * still ahead, exactly as an unheld send would.
 */
export const approveSend = mutation({
	args: { campaignId: v.id('campaigns') },
	returns: v.null(),
	handler: async (ctx, { campaignId }) => {
		const moderator = await requireSiteModerator(ctx);
		const actor = moderator.user;
		const campaign = await heldSend(ctx, campaignId);
		await refuseOwnBrand(ctx, moderator, campaign.publisherId);
		const publisher = (await ctx.db.get(campaign.publisherId))!;
		if (publisher.status !== 'approved') throw new ConvexError({ code: 'PUBLISHER_INACTIVE' });
		const promotion = await ctx.db.get(campaign.promotionId);
		if (promotion?.status !== 'active') throw new ConvexError({ code: 'PROMOTION_REMOVED' });
		const at = Math.max(Date.now(), campaign.scheduledFor ?? 0);
		const scheduledStart = await ctx.scheduler.runAt(at, internal.fanout.begin, { campaignId });
		await ctx.db.patch(campaignId, { status: 'scheduled', startedAt: at, scheduledStart });
		await ctx.db.insert('auditEvents', {
			actorId: actor._id,
			action: 'send.approved',
			publisherId: campaign.publisherId,
			promotionId: campaign.promotionId
		});
		return null;
	}
});

/**
 * Reject a send held for review: it never goes out. The publisher sees the reason in the studio,
 * never the note; both are in the audit log.
 */
export const rejectSend = mutation({
	args: { campaignId: v.id('campaigns'), reason: v.string(), note: v.optional(v.string()) },
	returns: v.null(),
	handler: async (ctx, { campaignId, reason, note }) => {
		const moderator = await requireSiteModerator(ctx);
		const actor = moderator.user;
		const trimmed = checkedNote(reason, note);
		const campaign = await heldSend(ctx, campaignId);
		await refuseOwnBrand(ctx, moderator, campaign.publisherId);
		const now = Date.now();
		await ctx.db.patch(campaignId, { status: 'rejected', rejectedReason: reason, finishedAt: now });
		const job = await ctx.db
			.query('deliveryJobs')
			.withIndex('by_campaign', (q) => q.eq('campaignId', campaignId))
			.unique();
		if (job) await ctx.db.patch(job._id, { status: 'canceled', updatedAt: now });
		await ctx.db.insert('auditEvents', {
			actorId: actor._id,
			action: 'send.rejected',
			publisherId: campaign.publisherId,
			promotionId: campaign.promotionId,
			reason,
			note: trimmed
		});
		return null;
	}
});

/** The campaign and its waiting update, or `WRONG_STATUS` when that is no longer the one seen. */
async function heldUpdate(
	ctx: MutationCtx,
	campaignId: Id<'campaigns'>,
	revisionId: Id<'publicationRevisions'>
) {
	const campaign = await ctx.db.get(campaignId);
	if (campaign === null) throw new ConvexError({ code: 'NOT_FOUND' });
	const update = campaign.pendingUpdate;
	if (update?.revisionId !== revisionId) throw new ConvexError({ code: 'WRONG_STATUS' });
	return { campaign, update };
}

/**
 * Approve an update held for review (design 37): everyone who got the promotion sees it at once.
 * `revisionId` is the version the admin looked at, so one swapped in meanwhile isn't let through.
 */
export const approveUpdate = mutation({
	args: { campaignId: v.id('campaigns'), revisionId: v.id('publicationRevisions') },
	returns: v.null(),
	handler: async (ctx, { campaignId, revisionId }) => {
		const moderator = await requireSiteModerator(ctx);
		const actor = moderator.user;
		const { campaign, update } = await heldUpdate(ctx, campaignId, revisionId);
		await refuseOwnBrand(ctx, moderator, campaign.publisherId);
		const publisher = (await ctx.db.get(campaign.publisherId))!;
		if (publisher.status !== 'approved') throw new ConvexError({ code: 'PUBLISHER_INACTIVE' });
		const promotion = await ctx.db.get(campaign.promotionId);
		if (promotion?.status !== 'active') throw new ConvexError({ code: 'PROMOTION_REMOVED' });
		// The queue showed its warnings, so they're settled.
		await applyUpdate(ctx, campaign, {
			revisionId,
			draftVersion: update.draftVersion,
			warnings: []
		});
		await ctx.db.insert('auditEvents', {
			actorId: actor._id,
			action: 'update.approved',
			publisherId: campaign.publisherId,
			promotionId: campaign.promotionId
		});
		return null;
	}
});

/** Reject an update held for review: followers keep the version they have. As `rejectSend`. */
export const rejectUpdate = mutation({
	args: {
		campaignId: v.id('campaigns'),
		revisionId: v.id('publicationRevisions'),
		reason: v.string(),
		note: v.optional(v.string())
	},
	returns: v.null(),
	handler: async (ctx, { campaignId, revisionId, reason, note }) => {
		const moderator = await requireSiteModerator(ctx);
		const actor = moderator.user;
		const trimmed = checkedNote(reason, note);
		const { campaign } = await heldUpdate(ctx, campaignId, revisionId);
		await refuseOwnBrand(ctx, moderator, campaign.publisherId);
		await ctx.db.patch(campaignId, { pendingUpdate: undefined, updateRejected: reason });
		await ctx.db.insert('auditEvents', {
			actorId: actor._id,
			action: 'update.rejected',
			publisherId: campaign.publisherId,
			promotionId: campaign.promotionId,
			reason,
			note: trimmed
		});
		return null;
	}
});

/**
 * Sends waiting for review, oldest first, with what the admin needs to decide: the revision as
 * it would go out, who it would reach and when. For the moderation queue (issue 64).
 */
export const heldSends = query({
	args: {},
	returns: v.array(
		v.object({
			campaignId: v.id('campaigns'),
			promotionId: v.id('promotions'),
			publisherId: v.id('publishers'),
			publisher: v.string(),
			title: v.string(),
			heldAt: v.number(),
			scheduledFor: v.optional(v.number()),
			followers: v.number(),
			html: v.string(),
			css: v.string()
		})
	),
	handler: async (ctx) => {
		await requireSuperAdmin(ctx);
		const held = await ctx.db
			.query('campaigns')
			.withIndex('by_status', (q) => q.eq('status', 'review'))
			.collect();
		return await Promise.all(
			held.map(async (campaign) => {
				const revision = (await ctx.db.get(campaign.revisionId))!;
				const artifact = (await ctx.db.get(revision.artifactId))!;
				const publisher = (await ctx.db.get(campaign.publisherId))!;
				return {
					campaignId: campaign._id,
					promotionId: campaign.promotionId,
					publisherId: campaign.publisherId,
					publisher: publisher.name,
					title: revision.title,
					heldAt: campaign._creationTime,
					scheduledFor: campaign.scheduledFor,
					followers: await audienceOf(ctx, campaign.publisherId, campaign.topics),
					html: artifact.html,
					css: artifact.css
				};
			})
		);
	}
});

const queueKind = v.union(
	v.literal('held'),
	/** Design 37: an update to a promotion already sent, from a publisher who isn't verified. */
	v.literal('update'),
	v.literal('reported'),
	v.literal('flagged'),
	/** Issue 65: a publisher asking to be verified, whose proof was found. */
	v.literal('verification'),
	/** Issue 66: a publisher's appeal of a takedown or suspension. */
	v.literal('appeal')
);

const queueItem = v.object({
	kind: queueKind,
	/** Absent for a verification request, which has no promotion. */
	promotionId: v.optional(v.id('promotions')),
	/** The send to decide on, for a held one or an update. */
	campaignId: v.optional(v.id('campaigns')),
	/** The version to decide on, for an update. */
	revisionId: v.optional(v.id('publicationRevisions')),
	publisherId: v.id('publishers'),
	publisher: v.string(),
	/** Verified publishers' sends go out without review. */
	verified: v.boolean(),
	title: v.string(),
	/** When it joined the queue: held, first unsettled report, or published with warnings. */
	since: v.number(),
	/** Why it's here, one short line each. */
	why: v.array(v.string()),
	/** What readers wrote, with contact details taken out. Never shown to the brand. */
	notes: v.optional(v.array(v.string())),
	/** For reports the brand had first (design 38): why they're here, and what it wrote. */
	fromBrand: v.optional(
		v.object({
			why: v.string(),
			wrote: v.optional(v.object({ text: v.string(), by: v.string(), at: v.number() }))
		})
	),
	/** For a held send: its followers now, and when it would go out. */
	send: v.optional(v.object({ followers: v.number(), scheduledFor: v.optional(v.number()) })),
	/** For a verification request: the website, the domain and how its proof was found. */
	verification: v.optional(
		v.object({
			website: v.optional(v.string()),
			domain: v.string(),
			foundBy: v.union(v.literal('dns'), v.literal('meta')),
			foundAt: v.number(),
			/** When the publisher was approved, and how many promotions it has sent. */
			approvedAt: v.optional(v.number()),
			sent: v.number()
		})
	),
	/** For an appeal: the decision, the admin's private note, and the publisher's message. */
	appeal: v.optional(
		v.object({
			appealId: v.id('appeals'),
			kind: v.union(v.literal('takedown'), v.literal('suspension')),
			reason: v.optional(v.string()),
			note: v.optional(v.string()),
			decidedBy: v.string(),
			decidedAt: v.number(),
			message: v.string(),
			/** The caller made the decision, and another admin exists to decide its appeal. */
			ownDecision: v.boolean()
		})
	),
	/** The promotion, for every kind but a verification request and a suspension appeal. */
	html: v.optional(v.string()),
	css: v.optional(v.string())
});

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** The other subject a send tries (issue 79), so admins judge both. */
async function secondSubject(ctx: QueryCtx, campaign: Doc<'campaigns'>) {
	const others = campaign.subjectTest?.revisionIds.filter((id) => id !== campaign.revisionId) ?? [];
	return await Promise.all(
		others.map(async (id) => `Also tests the subject “${(await ctx.db.get(id))!.title}”`)
	);
}

/**
 * The moderation queue (issue 64, design 15), oldest first: sends held from publishers who aren't
 * verified, live promotions with reports since an admin last kept them, and live promotions
 * published with prepublish warnings since then. A promotion both reported and flagged shows
 * once, as reported, with its warnings among the reasons.
 */
/** How a case left its brand, for whoever decides it now. */
async function fromBrand(ctx: Ctx, found: Doc<'reportCases'>) {
	const { escalation, closed } = found;
	if (!escalation) return undefined;
	const wrote =
		escalation.why === 'sent' && escalation.message
			? { text: escalation.message, by: escalation.by, at: escalation.at }
			: closed && { text: closed.reply, by: closed.by, at: closed.at };
	const author = wrote?.by ? await ctx.db.get(wrote.by) : null;
	return {
		why: {
			sent: 'The brand sent it to you',
			overdue: `Nobody at the brand closed it in ${caseDays} days`,
			more: `The brand closed it, then ${reportsAfterClosing} more readers reported it`
		}[escalation.why],
		wrote: wrote && {
			text: wrote.text,
			by: author ? displayName(author) : 'Someone at the brand',
			at: wrote.at
		}
	};
}

export const queue = query({
	args: {},
	returns: v.array(queueItem),
	handler: async (ctx) => {
		const moderator = await requireSiteModerator(ctx);
		const { user } = moderator;
		const own = await ownBrands(ctx, moderator);
		const items: Infer<typeof queueItem>[] = [];

		for (const campaign of await ctx.db
			.query('campaigns')
			.withIndex('by_status', (q) => q.eq('status', 'review'))
			.collect()) {
			const revision = (await ctx.db.get(campaign.revisionId))!;
			const artifact = (await ctx.db.get(revision.artifactId))!;
			const publisher = (await ctx.db.get(campaign.publisherId))!;
			items.push({
				kind: 'held',
				promotionId: campaign.promotionId,
				campaignId: campaign._id,
				publisherId: publisher._id,
				publisher: publisher.name,
				verified: publisher.verifiedAt !== undefined,
				title: revision.title,
				since: campaign._creationTime,
				why: [
					publisher.verifiedAt === undefined
						? `${publisher.name} isn’t verified yet`
						: `${publisher.name} was verified after this was sent`,
					...(await secondSubject(ctx, campaign)),
					...(campaign.warnings ?? [])
				],
				send: {
					followers: await followerCount(ctx, publisher._id),
					scheduledFor: campaign.scheduledFor
				},
				html: artifact.html,
				css: artifact.css
			});
		}

		for (const campaign of await ctx.db
			.query('campaigns')
			.withIndex('by_pending_update', (q) => q.gt('pendingUpdate.at', 0))
			.collect()) {
			const update = campaign.pendingUpdate!;
			const revision = (await ctx.db.get(update.revisionId))!;
			const artifact = (await ctx.db.get(revision.artifactId))!;
			const publisher = (await ctx.db.get(campaign.publisherId))!;
			items.push({
				kind: 'update',
				promotionId: campaign.promotionId,
				campaignId: campaign._id,
				revisionId: revision._id,
				publisherId: publisher._id,
				publisher: publisher.name,
				verified: publisher.verifiedAt !== undefined,
				title: revision.title,
				since: update.at,
				why: [
					`Changes a promotion ${plural(campaign.delivered, 'follower', 'followers')} already got`,
					publisher.verifiedAt === undefined
						? `${publisher.name} isn’t verified yet`
						: `${publisher.name} was verified after this was sent`,
					...update.warnings
				],
				html: artifact.html,
				css: artifact.css
			});
		}

		// Live promotions: reports and warnings newer than the last Keep.
		const unsettled = new Map<
			Id<'promotions'>,
			{ reports: Doc<'promotionReports'>[]; warnings: string[]; since: number }
		>();
		const entry = (promotionId: Id<'promotions'>) => {
			const found = unsettled.get(promotionId) ?? { reports: [], warnings: [], since: Infinity };
			unsettled.set(promotionId, found);
			return found;
		};
		const reviewedAt = new Map<Id<'promotions'>, number>();
		const lastKept = async (promotionId: Id<'promotions'>) => {
			if (!reviewedAt.has(promotionId)) {
				const promotion = await ctx.db.get(promotionId);
				reviewedAt.set(
					promotionId,
					promotion?.status === 'active' ? (promotion.reviewedAt ?? 0) : Infinity
				);
			}
			return reviewedAt.get(promotionId)!;
		};
		const cases = new Map<Id<'promotions'>, Doc<'reportCases'>>();
		for (const report of await ctx.db.query('promotionReports').collect()) {
			const reportCase = report.caseId ? await ctx.db.get(report.caseId) : null;
			// The brand has it, or has dealt with it.
			if (reportCase?.status === 'open' || reportCase?.status === 'closed') continue;
			if (report._creationTime <= (await lastKept(report.promotionId))) continue;
			const found = entry(report.promotionId);
			found.reports.push(report);
			if (reportCase) cases.set(report.promotionId, reportCase);
			found.since = Math.min(found.since, report._creationTime);
		}
		for (const campaign of await ctx.db
			.query('campaigns')
			.withIndex('by_flagged', (q) => q.eq('flagged', true))
			.collect()) {
			if (campaign.status === 'review' || campaign.status === 'rejected') continue;
			if (campaign.status === 'canceled' && campaign.delivered === 0) continue;
			// The warnings are the update's, once there is one (design 37).
			const flaggedAt = campaign.update?.at ?? campaign._creationTime;
			if (flaggedAt <= (await lastKept(campaign.promotionId))) continue;
			const found = entry(campaign.promotionId);
			found.warnings.push(...(await secondSubject(ctx, campaign)), ...(campaign.warnings ?? []));
			found.since = Math.min(found.since, flaggedAt);
		}

		for (const [promotionId, found] of unsettled) {
			const promotion = (await ctx.db.get(promotionId))!;
			if (promotion.currentRevisionId === undefined) continue;
			const revision = (await ctx.db.get(promotion.currentRevisionId))!;
			const artifact = (await ctx.db.get(revision.artifactId))!;
			const publisher = (await ctx.db.get(promotion.publisherId))!;
			const reasons = new Map<string, number>();
			for (const report of found.reports) {
				reasons.set(report.reason, (reasons.get(report.reason) ?? 0) + 1);
			}
			const why = found.reports.length
				? [
						`${plural(found.reports.length, 'report', 'reports')}: ${[...reasons]
							.sort((a, b) => b[1] - a[1])
							.map(([reason, count]) => `${reason} (${count})`)
							.join(', ')}`
					]
				: [];
			const notes = found.reports.flatMap((r) => (r.note ? [redactNote(r.note)] : []));
			const reportCase = cases.get(promotionId);
			items.push({
				kind: found.reports.length ? 'reported' : 'flagged',
				promotionId,
				publisherId: publisher._id,
				publisher: publisher.name,
				verified: publisher.verifiedAt !== undefined,
				title: revision.title,
				since: found.since,
				why: [
					...why,
					// What's shown here isn't what everyone reported.
					...(found.reports.some((r) => r._creationTime < revision.publishedAt)
						? ['Changed since it was reported']
						: []),
					...new Set(found.warnings)
				],
				notes: notes.length ? notes : undefined,
				fromBrand: reportCase && (await fromBrand(ctx, reportCase)),
				html: artifact.html,
				css: artifact.css
			});
		}
		// Appeals and verification are for SuperAdmins.
		if (!moderator.superAdmin) {
			return items.filter((i) => !own.has(i.publisherId)).sort((a, b) => a.since - b.since);
		}
		const admins = await superAdminIds(ctx);
		for (const appeal of await ctx.db
			.query('appeals')
			.withIndex('by_status', (q) => q.eq('status', 'waiting'))
			.collect()) {
			const decision = (await ctx.db.get(appeal.decisionId))!;
			const publisher = (await ctx.db.get(appeal.publisherId))!;
			const decidedBy = await ctx.db.get(decision.actorId);
			let html: string | undefined;
			let css: string | undefined;
			let title = `${publisher.name} appeals its suspension`;
			if (appeal.kind === 'takedown') {
				const promotion = (await ctx.db.get(appeal.promotionId!))!;
				const revision = promotion.currentRevisionId
					? await ctx.db.get(promotion.currentRevisionId)
					: null;
				const artifact = revision ? await ctx.db.get(revision.artifactId) : null;
				html = artifact?.html;
				css = artifact?.css;
				title = revision?.title ?? promotion.title;
			}
			items.push({
				kind: 'appeal',
				promotionId: appeal.promotionId,
				publisherId: publisher._id,
				publisher: publisher.name,
				verified: publisher.verifiedAt !== undefined,
				title,
				since: appeal._creationTime,
				why: [
					appeal.kind === 'takedown'
						? `${publisher.name} appeals the takedown`
						: `${publisher.name} appeals its suspension`
				],
				appeal: {
					appealId: appeal._id,
					kind: appeal.kind,
					reason: decision.reason,
					note: decision.note && redactNote(decision.note),
					decidedBy: decidedBy?.name ?? 'An admin',
					decidedAt: decision._creationTime,
					message: appeal.message,
					ownDecision: decision.actorId === user._id && admins.size > 1
				},
				html,
				css
			});
		}

		for (const request of await ctx.db
			.query('publisherVerifications')
			.withIndex('by_status', (q) => q.eq('status', 'found'))
			.collect()) {
			const publisher = (await ctx.db.get(request.publisherId))!;
			if (publisher.status !== 'approved' || publisher.verifiedAt !== undefined) continue;
			const campaigns = await ctx.db
				.query('campaigns')
				.withIndex('by_publisher', (q) => q.eq('publisherId', publisher._id))
				.collect();
			items.push({
				kind: 'verification',
				publisherId: publisher._id,
				publisher: publisher.name,
				verified: false,
				title: `${publisher.name} asks to be verified`,
				since: request.foundAt ?? request._creationTime,
				why: [
					request.foundBy === 'dns'
						? `The TXT record is on ${request.domain}`
						: `The meta tag is on ${request.domain}’s home page`
				],
				verification: {
					website: publisher.website,
					domain: request.domain,
					foundBy: request.foundBy ?? 'dns',
					foundAt: request.foundAt ?? request._creationTime,
					approvedAt: publisher.statusChangedAt,
					sent: campaigns.filter((c) => c.delivered > 0).length
				}
			});
		}
		return items.sort((a, b) => a.since - b.since);
	}
});

/**
 * Keep it, or Looks fine: a reported or flagged promotion was looked at and stays in inboxes.
 * Its reports and warnings so far are settled; new ones bring it back to the queue.
 */
export const keep = mutation({
	args: { promotionId: v.id('promotions') },
	returns: v.null(),
	handler: async (ctx, { promotionId }) => {
		const moderator = await requireSiteModerator(ctx);
		const actor = moderator.user;
		const promotion = await promotionIn(ctx, promotionId, 'active');
		await refuseOwnBrand(ctx, moderator, promotion.publisherId);
		// Settles exactly what exists now: the newest report or send it has, which can be a fraction
		// of a millisecond later than `Date.now()`. Anything made after this Keep is newer still.
		const reports = await ctx.db
			.query('promotionReports')
			.withIndex('by_promotion_reporter', (q) => q.eq('promotionId', promotionId))
			.collect();
		const campaigns = await ctx.db
			.query('campaigns')
			.withIndex('by_promotion', (q) => q.eq('promotionId', promotionId))
			.collect();
		const newest = Math.max(Date.now(), ...[...reports, ...campaigns].map((d) => d._creationTime));
		await ctx.db.patch(promotionId, {
			reviewedAt: newest,
			previousReviewedAt: promotion.reviewedAt
		});
		await decideCase(ctx, promotionId, 'kept');
		await ctx.db.insert('auditEvents', {
			actorId: actor._id,
			action: 'promotion.kept',
			publisherId: promotion.publisherId,
			promotionId
		});
		return null;
	}
});

/** Undo a Keep: its reports and warnings are back in the queue. */
export const undoKeep = mutation({
	args: { promotionId: v.id('promotions') },
	returns: v.null(),
	handler: async (ctx, { promotionId }) => {
		const moderator = await requireSiteModerator(ctx);
		const actor = moderator.user;
		const promotion = await promotionIn(ctx, promotionId, 'active');
		await refuseOwnBrand(ctx, moderator, promotion.publisherId);
		if (promotion.reviewedAt === undefined) throw new ConvexError({ code: 'WRONG_STATUS' });
		await ctx.db.patch(promotionId, {
			reviewedAt: promotion.previousReviewedAt,
			previousReviewedAt: undefined
		});
		await undecideCase(ctx, promotionId);
		await ctx.db.insert('auditEvents', {
			actorId: actor._id,
			action: 'promotion.reopened',
			publisherId: promotion.publisherId,
			promotionId
		});
		return null;
	}
});

/**
 * Undo a decision on a held send: a rejected one, or an approved one that hasn't started going
 * out yet, waits for review again. Refused with `WRONG_STATUS` once it has started.
 */
export const reopenSend = mutation({
	args: { campaignId: v.id('campaigns') },
	returns: v.null(),
	handler: async (ctx, { campaignId }) => {
		const moderator = await requireSiteModerator(ctx);
		const actor = moderator.user;
		const campaign = await ctx.db.get(campaignId);
		if (campaign === null) throw new ConvexError({ code: 'NOT_FOUND' });
		await refuseOwnBrand(ctx, moderator, campaign.publisherId);
		const approvedNotStarted = campaign.status === 'scheduled' && campaign.scheduledStart;
		if (!campaign.held || (campaign.status !== 'rejected' && !approvedNotStarted)) {
			throw new ConvexError({ code: 'WRONG_STATUS' });
		}
		if (campaign.scheduledStart) await ctx.scheduler.cancel(campaign.scheduledStart);
		await ctx.db.patch(campaignId, {
			status: 'review',
			rejectedReason: undefined,
			finishedAt: undefined,
			scheduledStart: undefined
		});
		const job = await ctx.db
			.query('deliveryJobs')
			.withIndex('by_campaign', (q) => q.eq('campaignId', campaignId))
			.unique();
		if (job) await ctx.db.patch(job._id, { status: 'waiting', updatedAt: Date.now() });
		await ctx.db.insert('auditEvents', {
			actorId: actor._id,
			action: 'send.reopened',
			publisherId: campaign.publisherId,
			promotionId: campaign.promotionId
		});
		return null;
	}
});
