import { convexTest } from 'convex-test';
import { expect, test } from 'vite-plus/test';
import { internal } from './_generated/api';
import schema from './schema';
import { modules } from './test.setup';

async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const userId = await ctx.db.insert('users', { tokenIdentifier: 'clerk|u1', clerkId: 'u1' });
		const otherId = await ctx.db.insert('users', { tokenIdentifier: 'clerk|u2', clerkId: 'u2' });
		const publisherId = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Solid wood furniture.',
			createdBy: userId
		});
		return { userId, otherId, publisherId };
	});
	const memberships = () => t.run((ctx) => ctx.db.query('publisherMemberships').collect());
	return { t, memberships, ...ids };
}

test('adding the same user to a publisher twice keeps one membership', async () => {
	const { t, memberships, userId, publisherId } = await seed();

	const first = await t.mutation(internal.memberships.add, { publisherId, userId, role: 'owner' });
	const second = await t.mutation(internal.memberships.add, { publisherId, userId, role: 'owner' });

	expect(second).toBe(first);
	expect(await memberships()).toHaveLength(1);
});

test('adding an existing member with another role updates the role', async () => {
	const { t, memberships, userId, publisherId } = await seed();

	await t.mutation(internal.memberships.add, { publisherId, userId, role: 'owner' });
	await t.mutation(internal.memberships.add, { publisherId, userId, role: 'designer' });

	expect(await memberships()).toMatchObject([{ userId, role: 'designer' }]);
});

test('different users each get their own membership', async () => {
	const { t, memberships, userId, otherId, publisherId } = await seed();

	await t.mutation(internal.memberships.add, { publisherId, userId, role: 'owner' });
	await t.mutation(internal.memberships.add, { publisherId, userId: otherId, role: 'designer' });

	expect(await memberships()).toHaveLength(2);
});
