import { v } from 'convex/values';
import { internalMutation } from './_generated/server';
import { membershipRole } from './schema';

/**
 * Adds a user to a publisher. A user has at most one membership per publisher: Convex has no
 * unique constraints, so the index is checked here. Mutations are serializable transactions,
 * so two concurrent calls cannot both insert.
 *
 * Calling it again for an existing member updates the role and returns the same membership.
 * Internal: public callers go through functions that check authorization first (issue 31).
 */
export const add = internalMutation({
	args: { publisherId: v.id('publishers'), userId: v.id('users'), role: membershipRole },
	returns: v.id('publisherMemberships'),
	handler: async (ctx, { publisherId, userId, role }) => {
		const existing = await ctx.db
			.query('publisherMemberships')
			.withIndex('by_publisher_user', (q) => q.eq('publisherId', publisherId).eq('userId', userId))
			.unique();
		if (existing) {
			if (existing.role !== role) await ctx.db.patch(existing._id, { role });
			return existing._id;
		}
		return await ctx.db.insert('publisherMemberships', { publisherId, userId, role });
	}
});
