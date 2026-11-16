import type { UserIdentity } from 'convex/server';
import { ConvexError } from 'convex/values';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { reverificationLevel, reverifyAfterMinutes } from './reverification';

// Every public query and mutation calls one of these before touching data (PLAN.md,
// "Authorization rules"). Identity comes from the Clerk token Convex has validated; roles and
// memberships come from Convex tables, never from the token or the client.
// `auth.test.ts` fails when a public function in `convex/` calls none of them.

type Ctx = QueryCtx | MutationCtx;

export type AuthErrorCode = 'UNAUTHENTICATED' | 'FORBIDDEN';

/** Thrown when the caller may not proceed. Clients read `error.data.code`. */
export class AuthError extends ConvexError<{ code: AuthErrorCode }> {
	constructor(code: AuthErrorCode) {
		super({ code });
	}
}

/**
 * The Clerk identity Convex validated for this request. Throws `UNAUTHENTICATED` when there is
 * none. Only for code that runs before the caller has a `users` row (`users.ensureUser`);
 * everything else uses `requireUser`.
 */
export async function requireIdentity(ctx: Pick<Ctx, 'auth'>): Promise<UserIdentity> {
	const identity = await ctx.auth.getUserIdentity();
	if (identity === null) throw new AuthError('UNAUTHENTICATED');
	return identity;
}

/**
 * The caller's `users` row, or null when the request has no valid token or the user has not
 * been synced from Clerk yet (`users.ensureUser`, issue 32).
 */
export async function getUser(ctx: Ctx): Promise<Doc<'users'> | null> {
	const identity = await ctx.auth.getUserIdentity();
	if (identity === null) return null;
	return await ctx.db
		.query('users')
		.withIndex('by_token', (q) => q.eq('tokenIdentifier', identity.tokenIdentifier))
		.unique();
}

/** The signed-in caller. Throws `UNAUTHENTICATED` when there is none. */
export async function requireUser(ctx: Ctx): Promise<Doc<'users'>> {
	const user = await getUser(ctx);
	if (user === null) throw new AuthError('UNAUTHENTICATED');
	return user;
}

/**
 * The caller and their membership of `publisherId`. Throws `FORBIDDEN` unless the caller is a
 * member of that publisher, and, when `roles` is given, holds one of those roles. Membership
 * of another publisher counts for nothing.
 */
export async function requirePublisherMember(
	ctx: Ctx,
	publisherId: Id<'publishers'>,
	roles?: ReadonlyArray<Doc<'publisherMemberships'>['role']>
): Promise<{ user: Doc<'users'>; membership: Doc<'publisherMemberships'> }> {
	const user = await requireUser(ctx);
	const membership = await ctx.db
		.query('publisherMemberships')
		.withIndex('by_publisher_user', (q) => q.eq('publisherId', publisherId).eq('userId', user._id))
		.unique();
	if (membership === null) throw new AuthError('FORBIDDEN');
	if (roles !== undefined && !roles.includes(membership.role)) throw new AuthError('FORBIDDEN');
	return { user, membership };
}

/**
 * The roles that run a publisher's team (issue 69): they invite and remove people, change roles,
 * get the publisher verified and appeal decisions. Designers make and publish promotions.
 */
export const managerRoles = ['owner', 'publisher_admin'] as const;

/** Whether `role` is one of `managerRoles`. */
export const isManager = (role: Doc<'publisherMemberships'>['role']) =>
	(managerRoles as readonly string[]).includes(role);

/** The caller, when they hold the SuperAdmin platform role. Throws `FORBIDDEN` otherwise. */
export async function requireSuperAdmin(ctx: Ctx): Promise<Doc<'users'>> {
	const user = await requireUser(ctx);
	const role = await ctx.db
		.query('platformRoles')
		.withIndex('by_user', (q) => q.eq('userId', user._id))
		.first();
	if (role === null || role.role !== 'superadmin') throw new AuthError('FORBIDDEN');
	return user;
}

/**
 * The caller, when they are a SuperAdmin who confirmed it's them in this session within the last
 * few minutes (issue 65): for actions that change who can publish or what reaches readers.
 * Throws `FORBIDDEN` for anyone else, and `REVERIFY` when there is no recent confirmation, which
 * the browser answers with `admin.reverify`, and Clerk's prompt if that finds none either.
 */
export async function requireRecentSuperAdmin(ctx: Ctx): Promise<Doc<'users'>> {
	const user = await requireSuperAdmin(ctx);
	const { sid } = await requireIdentity(ctx);
	const receipt =
		typeof sid === 'string'
			? await ctx.db
					.query('adminReverifications')
					.withIndex('by_sid', (q) => q.eq('sid', sid))
					.unique()
			: null;
	if (
		receipt === null ||
		receipt.userId !== user._id ||
		Date.now() - receipt.verifiedAt > reverifyAfterMinutes * 60_000
	) {
		throw new ConvexError({
			code: 'REVERIFY',
			level: reverificationLevel,
			afterMinutes: reverifyAfterMinutes
		});
	}
	return user;
}
