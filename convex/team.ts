import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import {
	internalQuery,
	mutation,
	query,
	type MutationCtx,
	type QueryCtx
} from './_generated/server';
import { getUser, isManager, managerRoles, requirePublisherMember, requireUser } from './lib/auth';
import { checkSeat } from './lib/planUsage';
import { spendRate } from './lib/rateLimits';
import {
	asRole,
	inviteLifetimeMs,
	inviteToken,
	isEmail,
	maxWaitingInvites,
	normalizeEmail
} from './lib/team';
import { addMembership } from './memberships';
import { invitableRole, membershipRole } from './schema';

// Publisher teams (issue 69, design 21, "option 1 with option 2's tabs"). Everyone on a team
// sees it; the owner and admins invite people by email, change roles and remove people. Nobody
// becomes owner this way, and nobody changes their own role or removes themselves here. Every
// change is written to `teamEvents`.

const member = v.object({
	userId: v.id('users'),
	name: v.string(),
	email: v.union(v.string(), v.null()),
	role: membershipRole,
	joinedAt: v.number(),
	you: v.boolean()
});

const waitingInvite = v.object({
	_id: v.id('publisherInvites'),
	email: v.string(),
	role: invitableRole,
	emailedAt: v.number(),
	expiresAt: v.number(),
	/** For Copy link. */
	token: v.string()
});

const nameOf = (user: Doc<'users'> | null) => user?.name ?? user?.email ?? 'Someone';

async function log(
	ctx: MutationCtx,
	event: Omit<Doc<'teamEvents'>, '_id' | '_creationTime'>
): Promise<void> {
	await ctx.db.insert('teamEvents', event);
}

async function waitingInvites(ctx: QueryCtx, publisherId: Id<'publishers'>) {
	return await ctx.db
		.query('publisherInvites')
		.withIndex('by_publisher_status', (q) =>
			q.eq('publisherId', publisherId).eq('status', 'waiting')
		)
		.collect();
}

/** Emails the invite, as it stands now, through Resend. */
async function emailInvite(ctx: MutationCtx, invite: Doc<'publisherInvites'>) {
	await spendRate(ctx, 'teamInvite', invite.publisherId);
	await ctx.scheduler.runAfter(0, internal.teamEmails.sendInvite, {
		inviteId: invite._id,
		emailedAt: invite.emailedAt
	});
}

/** The team and, for the owner and admins, the invites waiting. Members only. */
export const team = query({
	args: { publisherId: v.id('publishers') },
	returns: v.object({
		name: v.string(),
		yourRole: membershipRole,
		canManage: v.boolean(),
		members: v.array(member),
		invites: v.array(waitingInvite)
	}),
	handler: async (ctx, { publisherId }) => {
		const { user, membership } = await requirePublisherMember(ctx, publisherId);
		const publisher = (await ctx.db.get(publisherId))!;
		const memberships = await ctx.db
			.query('publisherMemberships')
			.withIndex('by_publisher_user', (q) => q.eq('publisherId', publisherId))
			.collect();
		const order = { owner: 0, publisher_admin: 1, moderator: 2, designer: 3 } as const;
		const members = (
			await Promise.all(
				memberships.map(async (m) => {
					const person = await ctx.db.get(m.userId);
					return {
						userId: m.userId,
						name: nameOf(person),
						email: person?.email ?? null,
						role: m.role,
						joinedAt: m._creationTime,
						you: m.userId === user._id
					};
				})
			)
		).sort((a, b) => order[a.role] - order[b.role] || a.joinedAt - b.joinedAt);
		const canManage = isManager(membership.role);
		const invites = canManage
			? (await waitingInvites(ctx, publisherId))
					.sort((a, b) => b.emailedAt - a.emailedAt)
					.map((i) => ({
						_id: i._id,
						email: i.email,
						role: i.role,
						emailedAt: i.emailedAt,
						expiresAt: i.expiresAt,
						token: i.token
					}))
			: [];
		return { name: publisher.name, yourRole: membership.role, canManage, members, invites };
	}
});

/**
 * Invite someone by email, as an admin, moderator or designer. Inviting an address already waiting changes
 * its role and emails it again. Owner and admins only; limited per publisher, and refused with
 * `PLAN_LIMIT` when the plan has no seat left (issue 78).
 */
export const invite = mutation({
	args: { publisherId: v.id('publishers'), email: v.string(), role: invitableRole },
	returns: v.id('publisherInvites'),
	handler: async (ctx, { publisherId, role, ...args }) => {
		const { user } = await requirePublisherMember(ctx, publisherId, managerRoles);
		const email = normalizeEmail(args.email);
		if (!isEmail(email)) throw new ConvexError({ code: 'INVALID_EMAIL' });

		const memberships = await ctx.db
			.query('publisherMemberships')
			.withIndex('by_publisher_user', (q) => q.eq('publisherId', publisherId))
			.collect();
		for (const m of memberships) {
			const person = await ctx.db.get(m.userId);
			if (person?.email && normalizeEmail(person.email) === email) {
				throw new ConvexError({ code: 'ALREADY_MEMBER' });
			}
		}

		const now = Date.now();
		const expiresAt = now + inviteLifetimeMs;
		const existing = (
			await ctx.db
				.query('publisherInvites')
				.withIndex('by_publisher_email', (q) => q.eq('publisherId', publisherId).eq('email', email))
				.collect()
		).find((i) => i.status === 'waiting');

		// One still waiting holds its seat already; one that expired needs it again.
		if (!existing || existing.expiresAt <= now) {
			await checkSeat(ctx, (await ctx.db.get(publisherId))!, now);
		}
		let inviteId: Id<'publisherInvites'>;
		if (existing) {
			await ctx.db.patch(existing._id, { role, emailedAt: now, expiresAt, invitedBy: user._id });
			inviteId = existing._id;
		} else {
			if ((await waitingInvites(ctx, publisherId)).length >= maxWaitingInvites) {
				throw new ConvexError({ code: 'TOO_MANY_INVITES', limit: maxWaitingInvites });
			}
			inviteId = await ctx.db.insert('publisherInvites', {
				publisherId,
				email,
				role,
				token: inviteToken(),
				invitedBy: user._id,
				status: 'waiting',
				emailedAt: now,
				expiresAt
			});
		}
		await emailInvite(ctx, (await ctx.db.get(inviteId))!);
		await log(ctx, { publisherId, actorId: user._id, action: 'invited', email, role });
		return inviteId;
	}
});

async function inviteById(ctx: MutationCtx, inviteId: Id<'publisherInvites'>) {
	const invite = await ctx.db.get(inviteId);
	if (invite === null) throw new ConvexError({ code: 'NOT_FOUND' });
	return invite;
}

/** Email a waiting invite again, which gives it another 14 days. Owner and admins only. */
export const resend = mutation({
	args: { inviteId: v.id('publisherInvites') },
	returns: v.null(),
	handler: async (ctx, { inviteId }) => {
		const invite = await inviteById(ctx, inviteId);
		await requirePublisherMember(ctx, invite.publisherId, managerRoles);
		if (invite.status !== 'waiting') throw new ConvexError({ code: 'NOT_WAITING' });
		const now = Date.now();
		if (invite.expiresAt <= now) {
			await checkSeat(ctx, (await ctx.db.get(invite.publisherId))!, now);
		}
		await ctx.db.patch(inviteId, { emailedAt: now, expiresAt: now + inviteLifetimeMs });
		await emailInvite(ctx, (await ctx.db.get(inviteId))!);
		return null;
	}
});

/** Withdraw a waiting invite: its link stops working. Owner and admins only. */
export const withdraw = mutation({
	args: { inviteId: v.id('publisherInvites') },
	returns: v.null(),
	handler: async (ctx, { inviteId }) => {
		const invite = await inviteById(ctx, inviteId);
		const { user } = await requirePublisherMember(ctx, invite.publisherId, managerRoles);
		if (invite.status !== 'waiting') throw new ConvexError({ code: 'NOT_WAITING' });
		await ctx.db.patch(inviteId, {
			status: 'withdrawn',
			decidedBy: user._id,
			decidedAt: Date.now()
		});
		await log(ctx, {
			publisherId: invite.publisherId,
			actorId: user._id,
			action: 'invite.withdrawn',
			email: invite.email,
			role: invite.role
		});
		return null;
	}
});

/**
 * Another member's membership, which `user`, who runs the team, may change: never the owner's
 * or their own.
 */
async function changeableMember(
	ctx: MutationCtx,
	user: Doc<'users'>,
	publisherId: Id<'publishers'>,
	userId: Id<'users'>
) {
	if (userId === user._id) throw new ConvexError({ code: 'NOT_YOURSELF' });
	const membership = await ctx.db
		.query('publisherMemberships')
		.withIndex('by_publisher_user', (q) => q.eq('publisherId', publisherId).eq('userId', userId))
		.unique();
	if (membership === null) throw new ConvexError({ code: 'NOT_FOUND' });
	if (membership.role === 'owner') throw new ConvexError({ code: 'OWNER' });
	return membership;
}

/** Make another member an admin, moderator or designer. Owner and admins only; never the owner. */
export const setRole = mutation({
	args: { publisherId: v.id('publishers'), userId: v.id('users'), role: invitableRole },
	returns: v.null(),
	handler: async (ctx, { publisherId, userId, role }) => {
		const { user } = await requirePublisherMember(ctx, publisherId, managerRoles);
		const membership = await changeableMember(ctx, user, publisherId, userId);
		if (membership.role === role) return null;
		await ctx.db.patch(membership._id, { role });
		await log(ctx, {
			publisherId,
			actorId: user._id,
			action: 'role.changed',
			userId,
			role,
			previousRole: membership.role
		});
		return null;
	}
});

/** Take another member off the team. Owner and admins only; never the owner. */
export const remove = mutation({
	args: { publisherId: v.id('publishers'), userId: v.id('users') },
	returns: v.null(),
	handler: async (ctx, { publisherId, userId }) => {
		const { user } = await requirePublisherMember(ctx, publisherId, managerRoles);
		const membership = await changeableMember(ctx, user, publisherId, userId);
		await ctx.db.delete(membership._id);
		await log(ctx, {
			publisherId,
			actorId: user._id,
			action: 'removed',
			userId,
			previousRole: membership.role
		});
		return null;
	}
});

const invitationState = v.union(
	v.literal('waiting'),
	v.literal('expired'),
	v.literal('accepted'),
	v.literal('declined'),
	v.literal('withdrawn')
);

/**
 * The invite behind a join link, for the join page: the publisher, the role, who invited, and
 * the address it was sent to. Null for a token that isn't an invite's.
 */
export const invitation = query({
	args: { token: v.string() },
	returns: v.union(
		v.null(),
		v.object({
			publisherName: v.string(),
			publisherSlug: v.string(),
			role: invitableRole,
			roleSentence: v.string(),
			inviterName: v.string(),
			email: v.string(),
			state: invitationState,
			/** The signed-in person's address, when someone is signed in. */
			yourEmail: v.union(v.string(), v.null()),
			/** Whether the signed-in person is already on the team. */
			member: v.boolean()
		})
	),
	handler: async (ctx, { token }) => {
		// auth: public — the join page opens signed out too. The token is a secret only the
		// invitee was sent, and joining needs them signed in with the invited address.
		const invite = await ctx.db
			.query('publisherInvites')
			.withIndex('by_token', (q) => q.eq('token', token))
			.unique();
		if (invite === null) return null;
		const publisher = await ctx.db.get(invite.publisherId);
		if (publisher === null) return null;
		const user = await getUser(ctx);
		const member =
			user !== null &&
			(await ctx.db
				.query('publisherMemberships')
				.withIndex('by_publisher_user', (q) =>
					q.eq('publisherId', invite.publisherId).eq('userId', user._id)
				)
				.unique()) !== null;
		const state: Doc<'publisherInvites'>['status'] | 'expired' =
			invite.status === 'waiting' && invite.expiresAt <= Date.now() ? 'expired' : invite.status;
		return {
			publisherName: publisher.name,
			publisherSlug: publisher.slug,
			role: invite.role,
			roleSentence: asRole(invite.role),
			inviterName: nameOf(await ctx.db.get(invite.invitedBy)),
			email: invite.email,
			state,
			yourEmail: user?.email ?? null,
			member
		};
	}
});

/** A waiting, unexpired invite meant for the signed-in caller's address. */
async function yourInvite(ctx: MutationCtx, user: Doc<'users'>, token: string) {
	const invite = await ctx.db
		.query('publisherInvites')
		.withIndex('by_token', (q) => q.eq('token', token))
		.unique();
	if (invite === null) throw new ConvexError({ code: 'NOT_FOUND' });
	if (invite.status !== 'waiting') throw new ConvexError({ code: 'NOT_WAITING' });
	if (invite.expiresAt <= Date.now()) throw new ConvexError({ code: 'EXPIRED' });
	if (!user.email || normalizeEmail(user.email) !== invite.email) {
		throw new ConvexError({ code: 'WRONG_ACCOUNT' });
	}
	return invite;
}

/** Join the team with the invite's role. Only for the address it was sent to. */
export const accept = mutation({
	args: { token: v.string() },
	returns: v.id('publishers'),
	handler: async (ctx, { token }) => {
		const user = await requireUser(ctx);
		const invite = await yourInvite(ctx, user, token);
		const existing = await ctx.db
			.query('publisherMemberships')
			.withIndex('by_publisher_user', (q) =>
				q.eq('publisherId', invite.publisherId).eq('userId', user._id)
			)
			.unique();
		if (existing === null) {
			await addMembership(ctx, {
				publisherId: invite.publisherId,
				userId: user._id,
				role: invite.role
			});
		}
		await ctx.db.patch(invite._id, {
			status: 'accepted',
			decidedBy: user._id,
			decidedAt: Date.now()
		});
		await log(ctx, {
			publisherId: invite.publisherId,
			actorId: user._id,
			action: 'joined',
			userId: user._id,
			email: invite.email,
			role: existing?.role ?? invite.role
		});
		return invite.publisherId;
	}
});

/** Turn the invite down. Only for the address it was sent to. */
export const decline = mutation({
	args: { token: v.string() },
	returns: v.null(),
	handler: async (ctx, { token }) => {
		const user = await requireUser(ctx);
		const invite = await yourInvite(ctx, user, token);
		await ctx.db.patch(invite._id, {
			status: 'declined',
			decidedBy: user._id,
			decidedAt: Date.now()
		});
		await log(ctx, {
			publisherId: invite.publisherId,
			actorId: user._id,
			action: 'declined',
			email: invite.email,
			role: invite.role
		});
		return null;
	}
});

/** What the invite email needs, while the invite still waits. */
export const forEmail = internalQuery({
	args: { inviteId: v.id('publisherInvites'), emailedAt: v.number() },
	returns: v.union(
		v.null(),
		v.object({
			to: v.string(),
			token: v.string(),
			publisherName: v.string(),
			inviterName: v.string(),
			roleSentence: v.string()
		})
	),
	handler: async (ctx, { inviteId, emailedAt }) => {
		const invite = await ctx.db.get(inviteId);
		// Withdrawn, decided, or emailed again since this was scheduled: nothing to send.
		if (invite === null || invite.status !== 'waiting' || invite.emailedAt !== emailedAt)
			return null;
		const publisher = await ctx.db.get(invite.publisherId);
		if (publisher === null) return null;
		return {
			to: invite.email,
			token: invite.token,
			publisherName: publisher.name,
			inviterName: nameOf(await ctx.db.get(invite.invitedBy)),
			roleSentence: asRole(invite.role)
		};
	}
});
