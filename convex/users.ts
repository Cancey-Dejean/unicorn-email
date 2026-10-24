import { v } from 'convex/values';
import type { Id } from './_generated/dataModel';
import { internalMutation, type MutationCtx, mutation, query } from './_generated/server';
import { getUser, requireIdentity } from './lib/auth';
import { tokenIdentifierFor } from './lib/clerk';

// A Clerk user gets a `users` row from whichever arrives first: the Clerk webhook
// (`upsertFromClerk`, via `http.ts`) or the app calling `ensureUser` after sign-in. Both look the
// user up by Clerk ID before inserting, and mutations are serializable transactions, so a user
// ends up with exactly one row.

const profile = {
	email: v.optional(v.string()),
	name: v.optional(v.string()),
	imageUrl: v.optional(v.string())
};

/**
 * Creates or updates the user a Clerk `user.created` or `user.updated` webhook describes. The
 * profile mirrors Clerk: a field Clerk no longer has is removed.
 */
export const upsertFromClerk = internalMutation({
	args: { clerkId: v.string(), ...profile },
	returns: v.id('users'),
	handler: (ctx, args) => upsertClerkUser(ctx, args)
});

/** `upsertFromClerk`'s logic, for other mutations (the seed) to share. */
export async function upsertClerkUser(
	ctx: MutationCtx,
	{
		clerkId,
		email,
		name,
		imageUrl
	}: { clerkId: string; email?: string; name?: string; imageUrl?: string }
): Promise<Id<'users'>> {
	// Listed one by one: a missing argument arrives as an absent key, and only an explicit
	// `undefined` makes `patch` remove the field.
	const fields = { email, name, imageUrl };
	const existing = await ctx.db
		.query('users')
		.withIndex('by_clerk_id', (q) => q.eq('clerkId', clerkId))
		.unique();
	if (existing) {
		await ctx.db.patch(existing._id, fields);
		return existing._id;
	}
	const issuer = process.env.CLERK_JWT_ISSUER_DOMAIN;
	if (!issuer) throw new Error('CLERK_JWT_ISSUER_DOMAIN is not set on this Convex deployment');
	return await ctx.db.insert('users', {
		tokenIdentifier: tokenIdentifierFor(clerkId, issuer),
		clerkId,
		...fields
	});
}

/**
 * The caller's `users` row, created from their Clerk token if the webhook hasn't arrived yet.
 * The app calls it once after sign-in. On a new row, profile fields come from whatever the
 * token carries; empty token fields never blank out what the webhook wrote.
 */
export const ensureUser = mutation({
	args: {},
	returns: v.id('users'),
	handler: async (ctx) => {
		const identity = await requireIdentity(ctx);
		const fromToken = {
			...(identity.email ? { email: identity.email } : {}),
			...(identity.name ? { name: identity.name } : {}),
			...(identity.pictureUrl ? { imageUrl: identity.pictureUrl } : {})
		};

		const byToken = await ctx.db
			.query('users')
			.withIndex('by_token', (q) => q.eq('tokenIdentifier', identity.tokenIdentifier))
			.unique();
		if (byToken) return byToken._id;

		// Written by the webhook, with a token identifier built from CLERK_JWT_ISSUER_DOMAIN.
		// The token's own identifier is the one `requireUser` matches, so it wins.
		const byClerkId = await ctx.db
			.query('users')
			.withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
			.unique();
		if (byClerkId) {
			await ctx.db.patch(byClerkId._id, {
				tokenIdentifier: identity.tokenIdentifier,
				...fromToken
			});
			return byClerkId._id;
		}

		return await ctx.db.insert('users', {
			tokenIdentifier: identity.tokenIdentifier,
			clerkId: identity.subject,
			...fromToken
		});
	}
});

/**
 * Which parts of the app the caller may open, for the persona landing and the route-group
 * guards (issue 33). Advisory: the functions behind each area check again. A signed-in user with
 * no `users` row yet has no roles, which is right for someone who has just signed up.
 */
export const access = query({
	args: {},
	returns: v.object({ superAdmin: v.boolean(), publisherMember: v.boolean() }),
	handler: async (ctx) => {
		await requireIdentity(ctx);
		const user = await getUser(ctx);
		if (user === null) return { superAdmin: false, publisherMember: false };
		const role = await ctx.db
			.query('platformRoles')
			.withIndex('by_user', (q) => q.eq('userId', user._id))
			.first();
		const membership = await ctx.db
			.query('publisherMemberships')
			.withIndex('by_user', (q) => q.eq('userId', user._id))
			.first();
		return { superAdmin: role?.role === 'superadmin', publisherMember: membership !== null };
	}
});
