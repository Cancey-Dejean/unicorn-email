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
			platformRoles: (await ctx.db.query('platformRoles').collect()).length,
			subscriptions: (await ctx.db.query('subscriptions').collect()).length,
			promotions: (await ctx.db.query('promotions').collect()).length,
			revisions: (await ctx.db.query('publicationRevisions').collect()).length,
			artifacts: (await ctx.db.query('renderArtifacts').collect()).length,
			campaigns: (await ctx.db.query('campaigns').collect()).length,
			deliveries: (await ctx.db.query('inboxDeliveries').collect()).length,
			templates: (await ctx.db.query('templates').collect()).length,
			templateRevisions: (await ctx.db.query('templateRevisions').collect()).length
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

test('seeds one admin, eight publishers, four with a designer each, and three subscribers, plus three for the admin', async () => {
	const { t, counts, as } = setup();

	await t.mutation(internal.seed.run, { clerkIds });

	expect(await counts()).toEqual({
		users: 8,
		// Two applications waiting for approval and the admin e2e test's publisher.
		publishers: 11,
		memberships: 4,
		platformRoles: 1,
		// Nobody seeded follows the core-flow or public pages tests' publishers.
		subscriptions: 9,
		promotions: 15,
		revisions: 12,
		artifacts: 12,
		campaigns: 8,
		deliveries: 11,
		templates: 6,
		templateRevisions: 6
	});
	expect(await as('admin').query(api.users.access, {})).toEqual({
		superAdmin: true,
		siteModerator: false,
		publisherMember: false,
		brandModerator: false
	});
	expect(
		(await as('admin').query(api.admin.publishers, {}))
			.filter((p) => p.status !== 'approved' || p.slug === 'admin-test-shop')
			.map((p) => [p.name, p.status])
	).toEqual([
		['Copper Pot', 'pending'],
		['Paper Lantern Books', 'pending'],
		['Admin Test Shop', 'approved']
	]);
	for (const designer of [
		'alderOakDesigner',
		'northwindDesigner',
		'coreFlowDesigner',
		'publicPagesDesigner'
	] as const) {
		expect(await as(designer).query(api.users.access, {})).toEqual({
			superAdmin: false,
			siteModerator: false,
			publisherMember: true,
			brandModerator: true
		});
	}
	for (const subscriber of ['subscriberOne', 'subscriberTwo', 'coreFlowSubscriber'] as const) {
		expect(await as(subscriber).query(api.users.access, {})).toEqual({
			superAdmin: false,
			siteModerator: false,
			publisherMember: false,
			brandModerator: false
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

	expect((await counts()).users).toBe(8);
});

/** Titles in one of the caller's folders, newest first. */
async function folder(
	client: ReturnType<ReturnType<typeof setup>['as']>,
	name: 'inbox' | 'unread' | 'favorites' | 'archive'
) {
	const { page } = await client.query(api.inbox.list, {
		folder: name,
		paginationOpts: { numItems: 50, cursor: null }
	});
	return page.map((d) => d.title);
}

test('subscriber one has the design mock inbox, with something in every folder', async () => {
	const { t, as } = setup();
	await t.mutation(internal.seed.run, { clerkIds });
	const subscriber = as('subscriberOne');

	expect(await folder(subscriber, 'inbox')).toEqual([
		'The Autumn Table: 20% off solid oak dining',
		'New harvest: Ethiopia Guji is back',
		'Meet the Stride 4',
		'Winter reading list, chosen by our editors',
		'Studio seconds sale opens Friday',
		'Pack list: three days on the coast trail'
	]);
	expect(await folder(subscriber, 'unread')).toEqual([
		'The Autumn Table: 20% off solid oak dining',
		'New harvest: Ethiopia Guji is back',
		'Winter reading list, chosen by our editors'
	]);
	expect(await folder(subscriber, 'favorites')).toEqual([
		'New harvest: Ethiopia Guji is back',
		'Studio seconds sale opens Friday',
		'New harvest: Ethiopia Guji is back'
	]);
	expect(await folder(subscriber, 'archive')).toEqual([
		'New harvest: Ethiopia Guji is back',
		'Studio seconds sale opens Friday'
	]);
});

test('every seeded delivery opens with its reviewed content', async () => {
	const { t, as } = setup();
	await t.mutation(internal.seed.run, { clerkIds });
	const subscriber = as('subscriberOne');
	const { page } = await subscriber.query(api.inbox.list, {
		folder: 'inbox',
		paginationOpts: { numItems: 50, cursor: null }
	});

	for (const { _id } of page) {
		const reader = await subscriber.query(api.inbox.get, { deliveryId: _id });
		if (reader === null || 'removed' in reader) throw new Error('The delivery should be readable');
		expect(reader.html).toMatch(/<main|<article|<div/);
		expect(reader.css.length).toBeGreaterThan(0);
	}
});

test('subscriber two keeps what an unfollowed publisher sent before', async () => {
	const { t, as } = setup();
	await t.mutation(internal.seed.run, { clerkIds });

	expect(await folder(as('subscriberTwo'), 'favorites')).toEqual([
		'Pack list: three days on the coast trail'
	]);
	const tidewater = await t.run(async (ctx) => {
		const publisher = await ctx.db
			.query('publishers')
			.withIndex('by_slug', (q) => q.eq('slug', 'tidewater-outdoors'))
			.unique();
		return await ctx.db
			.query('subscriptions')
			.withIndex('by_publisher_revoked', (q) => q.eq('publisherId', publisher!._id))
			.collect();
	});
	// Subscriber one still follows; subscriber two's follow is revoked.
	expect(tidewater.filter((s) => s.revokedAt === undefined)).toHaveLength(1);
	expect(tidewater.filter((s) => s.revokedAt !== undefined)).toHaveLength(1);
});

test('seeding again keeps what a tester changed in the inbox', async () => {
	const { t, as } = setup();
	await t.mutation(internal.seed.run, { clerkIds });
	const subscriber = as('subscriberOne');
	const [first] = (
		await subscriber.query(api.inbox.list, {
			folder: 'unread',
			paginationOpts: { numItems: 1, cursor: null }
		})
	).page;
	await subscriber.mutation(api.inbox.update, { deliveryIds: [first._id], read: true });

	await t.mutation(internal.seed.run, { clerkIds });

	expect(await folder(subscriber, 'unread')).not.toContain(first.title);
});

test('each designer gets a gallery template and a draft started from it, and only their own', async () => {
	const { t, as } = setup();
	const drafts = await t.mutation(internal.seed.run, { clerkIds });
	expect(drafts.map((d) => d.draft)).toEqual([
		'New: walnut side table',
		'Holiday blend preorder',
		'Core flow starter'
	]);

	const alderOak = as('alderOakDesigner');
	const walnut = await alderOak.query(api.templates.get, { templateId: drafts[0].templateId });
	expect(walnut).toMatchObject({ name: 'New: walnut side table', version: 1 });
	expect(walnut.promotionId).toBeDefined();
	expect(walnut.html).toContain('The Autumn Table');

	// Northwind's designer cannot open Alder & Oak's draft.
	await expect(
		as('northwindDesigner').query(api.templates.get, { templateId: drafts[0].templateId })
	).rejects.toThrow();

	// Running it again returns the same drafts and adds nothing.
	expect(await t.mutation(internal.seed.run, { clerkIds })).toEqual(drafts);
});

test('every brand has one public email, and the test shops have none', async () => {
	const { t } = setup();
	await t.mutation(internal.seed.run, { clerkIds });
	const emails = async (slug: string) =>
		(await t.query(api.brands.brand, { slug }))?.emails.map((e) => e.title);
	expect(await emails('northwind-coffee')).toEqual(['New harvest: Ethiopia Guji is back']);
	expect(await emails('lumen-running')).toEqual(['Meet the Stride 4']);
	expect(await emails('alder-oak')).toEqual(['From one oak board: the Fenwick chair']);
	expect(await emails('field-notes-press')).toEqual(['New from the press: the spring list']);
	expect(await emails('kiln-ceramics')).toEqual(['Glaze notes: celadon, twelve ways']);
	expect(await emails('tidewater-outdoors')).toEqual(['The lowest tides of the season']);
	// The public pages test's shop starts with nothing public.
	expect(await emails('public-pages-test-shop')).toEqual([]);

	// Seeding again puts a changed visibility back.
	await t.run(async (ctx) => {
		for (const p of await ctx.db.query('promotions').collect()) {
			await ctx.db.patch(p._id, { visibility: undefined });
		}
	});
	await t.mutation(internal.seed.run, { clerkIds });
	expect(await emails('northwind-coffee')).toHaveLength(1);
});
