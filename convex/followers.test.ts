// The stored follower count (issue 80): kept by every follow and unfollow, so nothing has to read
// every subscription to count a publisher's followers.
import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { followerCount } from './lib/followers';
import schema from './schema';
import { modules } from './test.setup';

async function seed() {
	const t = convexTest(schema, modules);
	const alderOak = await t.run(async (ctx) => {
		const createdBy = await ctx.db.insert('users', {
			tokenIdentifier: 'clerk|owner',
			clerkId: 'owner'
		});
		return await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Test publisher.',
			createdBy
		});
	});
	const as = async (clerkId: string) => {
		await t.run((ctx) => ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId }));
		return t.withIdentity({
			issuer: 'clerk',
			subject: clerkId,
			tokenIdentifier: `clerk|${clerkId}`
		});
	};
	const count = () => t.run((ctx) => followerCount(ctx, alderOak));
	const stored = () =>
		t.run(async (ctx) => (await ctx.db.query('followerCounts').first())?.count ?? null);
	return { t, alderOak, as, count, stored };
}

describe('follower count', () => {
	test('follows and unfollows keep it, and following twice counts once', async () => {
		const { alderOak, as, count, stored } = await seed();
		const follow = { publisherId: alderOak, source: 'brands' as const };
		const ana = await as('ana');
		const ben = await as('ben');

		await ana.mutation(api.subscriptions.follow, follow);
		await ana.mutation(api.subscriptions.follow, follow);
		await ben.mutation(api.subscriptions.follow, follow);
		expect(await stored()).toBe(2);
		expect(await count()).toBe(2);

		await ana.mutation(api.subscriptions.unfollow, { publisherId: alderOak });
		await ana.mutation(api.subscriptions.unfollow, { publisherId: alderOak });
		expect(await count()).toBe(1);

		await ana.mutation(api.subscriptions.follow, follow);
		expect(await count()).toBe(2);
	});

	test('a publisher with no stored count is counted from its subscriptions, then stored', async () => {
		const { t, alderOak, as, count, stored } = await seed();
		await t.run(async (ctx) => {
			for (const clerkId of ['a', 'b', 'c']) {
				const subscriberId = await ctx.db.insert('users', {
					tokenIdentifier: `clerk|${clerkId}`,
					clerkId
				});
				await ctx.db.insert('subscriptions', {
					subscriberId,
					publisherId: alderOak,
					consentedAt: 0,
					source: 'seed',
					...(clerkId === 'c' ? { revokedAt: 1 } : {})
				});
			}
		});
		expect(await stored()).toBeNull();
		expect(await count()).toBe(2);

		const dee = await as('dee');
		await dee.mutation(api.subscriptions.follow, { publisherId: alderOak, source: 'brands' });
		expect(await stored()).toBe(3);
		expect(await count()).toBe(3);
	});

	test('deleting an account takes its follows off the count', async () => {
		const { t, alderOak, as, count } = await seed();
		const ana = await as('ana');
		await ana.mutation(api.subscriptions.follow, { publisherId: alderOak, source: 'brands' });
		const ben = await as('ben');
		await ben.mutation(api.subscriptions.follow, { publisherId: alderOak, source: 'brands' });
		expect(await count()).toBe(2);

		await t.mutation(internal.account.eraseDeletedClerkUser, { clerkId: 'ana' });
		await t.finishAllScheduledFunctions(() => {});
		expect(await count()).toBe(1);
	});

	test('the studio and publishing read the stored count', async () => {
		const { t, alderOak, count } = await seed();
		await t.run((ctx) =>
			ctx.db.insert('followerCounts', { publisherId: alderOak as Id<'publishers'>, count: 100_000 })
		);
		expect(await count()).toBe(100_000);
	});
});
