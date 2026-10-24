import { v } from 'convex/values';
import type { Id } from './_generated/dataModel';
import { internalMutation } from './_generated/server';
import { seedPeople, seedPublishers, type SeedPerson } from './lib/seedData';
import { addMembership } from './memberships';
import { upsertClerkUser } from './users';

/** The Clerk user ID of each seed person. */
const clerkIds = v.object({
	admin: v.string(),
	alderOakDesigner: v.string(),
	northwindDesigner: v.string(),
	subscriberOne: v.string(),
	subscriberTwo: v.string()
} satisfies Record<SeedPerson, unknown>);

/**
 * Writes the seed people, publishers, memberships and the SuperAdmin role (issue 34). Run it
 * through `vp run seed`, which creates the people in Clerk first and passes their Clerk IDs.
 * Everything is looked up before it is inserted, so running it again changes nothing.
 * Internal, so only the CLI with deploy access can call it.
 */
export const run = internalMutation({
	args: { clerkIds },
	returns: v.null(),
	handler: async (ctx, args) => {
		const ids = {} as Record<SeedPerson, Id<'users'>>;
		for (const [key, person] of Object.entries(seedPeople) as [
			SeedPerson,
			(typeof seedPeople)[SeedPerson]
		][]) {
			ids[key] = await upsertClerkUser(ctx, {
				clerkId: args.clerkIds[key],
				email: person.email,
				name: `${person.firstName} ${person.lastName}`
			});
		}

		for (const { owner, ...fields } of seedPublishers) {
			const existing = await ctx.db
				.query('publishers')
				.withIndex('by_slug', (q) => q.eq('slug', fields.slug))
				.unique();
			const publisherId =
				existing?._id ??
				(await ctx.db.insert('publishers', {
					...fields,
					status: 'approved',
					createdBy: ids[owner]
				}));
			await addMembership(ctx, { publisherId, userId: ids[owner], role: 'owner' });
		}

		const adminRole = await ctx.db
			.query('platformRoles')
			.withIndex('by_user', (q) => q.eq('userId', ids.admin))
			.first();
		if (adminRole === null) {
			await ctx.db.insert('platformRoles', { userId: ids.admin, role: 'superadmin' });
		}
		return null;
	}
});
