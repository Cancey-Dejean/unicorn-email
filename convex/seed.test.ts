import { convexTest } from 'convex-test';
import { afterEach, beforeEach, expect, test, vi } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import { seedPeople, type SeedPerson } from './lib/seedData';
import schema from './schema';
import { modules } from './test.setup';

const issuer = 'https://example.clerk.accounts.dev';
const clerkIds = Object.fromEntries(
	Object.keys(seedPeople).map((key) => [key, `user_${key}`])
) as Record<SeedPerson, string>;

beforeEach(() => vi.stubEnv('CLERK_JWT_ISSUER_DOMAIN', issuer));
afterEach(() => vi.unstubAllEnvs());

function setup() {
	const t = convexTest(schema, modules);
	const counts = () =>
		t.run(async (ctx) => ({
			users: (await ctx.db.query('users').collect()).length,
			publishers: (await ctx.db.query('publishers').collect()).length,
			memberships: (await ctx.db.query('publisherMemberships').collect()).length,
			platformRoles: (await ctx.db.query('platformRoles').collect()).length
		}));
	/** `t` signed in as this seed person. */
	const as = (key: SeedPerson) =>
		t.withIdentity({
			issuer,
			subject: clerkIds[key],
			tokenIdentifier: `${issuer}|${clerkIds[key]}`
		});
	return { t, counts, as };
}

test('seeds one admin, two publishers with a designer each, and two subscribers', async () => {
	const { t, counts, as } = setup();

	await t.mutation(internal.seed.run, { clerkIds });

	expect(await counts()).toEqual({ users: 5, publishers: 2, memberships: 2, platformRoles: 1 });
	expect(await as('admin').query(api.users.access, {})).toEqual({
		superAdmin: true,
		publisherMember: false
	});
	for (const designer of ['alderOakDesigner', 'northwindDesigner'] as const) {
		expect(await as(designer).query(api.users.access, {})).toEqual({
			superAdmin: false,
			publisherMember: true
		});
	}
	for (const subscriber of ['subscriberOne', 'subscriberTwo'] as const) {
		expect(await as(subscriber).query(api.users.access, {})).toEqual({
			superAdmin: false,
			publisherMember: false
		});
	}
});

test('seeding twice does not duplicate records', async () => {
	const { t, counts } = setup();

	await t.mutation(internal.seed.run, { clerkIds });
	const first = await counts();
	await t.mutation(internal.seed.run, { clerkIds });

	expect(await counts()).toEqual(first);
});

test('keeps a user the Clerk webhook already created', async () => {
	const { t, counts } = setup();
	await t.mutation(internal.users.upsertFromClerk, { clerkId: clerkIds.admin, name: 'Morgan' });

	await t.mutation(internal.seed.run, { clerkIds });

	expect((await counts()).users).toBe(5);
});
