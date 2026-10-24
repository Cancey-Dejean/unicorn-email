import { query } from './_generated/server';

/**
 * Spike for ADR-001: returns the Clerk identity Convex sees for the caller, or null when the
 * request carries no valid token. Replaced by the helpers in `convex/lib/auth.ts` (issue 31).
 */
export const get = query({
	args: {},
	handler: async (ctx) => {
		// auth: public — reports what Convex sees, including no identity at all.
		const identity = await ctx.auth.getUserIdentity();
		if (identity === null) return null;
		return {
			subject: identity.subject,
			issuer: identity.issuer,
			tokenIdentifier: identity.tokenIdentifier,
			email: identity.email ?? null,
			name: identity.name ?? null
		};
	}
});
