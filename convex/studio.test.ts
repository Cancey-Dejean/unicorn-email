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

/** The seeded deployment, and `t` signed in as a seed person. */
async function seeded() {
	const t = convexTest(schema, modules);
	await t.mutation(internal.seed.run, { clerkIds });
	const as = (key: SeedPerson) =>
		t.withIdentity({
			issuer,
			subject: clerkIds[key],
			tokenIdentifier: `${issuer}|${clerkIds[key]}`
		});
	const alderOak = as('alderOakDesigner');
	const [publisher] = await alderOak.query(api.studio.publishers, {});
	return { t, as, alderOak, publisherId: publisher._id };
}

test("a designer sees their own publisher's promotions: the draft and the published one", async () => {
	const { alderOak, publisherId } = await seeded();
	expect(await alderOak.query(api.studio.publishers, {})).toEqual([
		{
			_id: publisherId,
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			role: 'owner',
			plans: false
		}
	]);

	const rows = await alderOak.query(api.studio.promotions, { publisherId });
	expect(rows.map((r) => [r.title, r.status])).toEqual(
		expect.arrayContaining([
			['New: walnut side table', 'draft'],
			['The Autumn Table: 20% off solid oak dining', 'published'],
			// Public on the brand page, published without a send.
			['From one oak board: the Fenwick chair', 'published']
		])
	);
	expect(rows).toHaveLength(3);
	const draft = rows.find((r) => r.status === 'draft')!;
	expect(draft.draftId).toBeDefined();
	expect(draft.preview?.html).toContain('The Autumn Table');
	const published = rows.find((r) => r.title === 'The Autumn Table: 20% off solid oak dining')!;
	// Two subscribers received the Autumn Table's one campaign.
	expect(published.delivered).toBe(2);
	expect(published.preview).toBeUndefined();

	expect(await alderOak.query(api.studio.published, { promotionId: published._id })).toMatchObject({
		title: 'The Autumn Table: 20% off solid oak dining'
	});
	expect(await alderOak.query(api.studio.summary, { publisherId })).toMatchObject({
		name: 'Alder & Oak',
		followers: 2
	});
});

test("another publisher's designer and subscribers are refused, and see no publishers", async () => {
	const { as, alderOak, publisherId } = await seeded();
	const rows = await alderOak.query(api.studio.promotions, { publisherId });
	for (const who of ['northwindDesigner', 'subscriberOne'] as const) {
		const outsider = as(who);
		await expect(outsider.query(api.studio.promotions, { publisherId })).rejects.toThrow();
		await expect(outsider.query(api.studio.summary, { publisherId })).rejects.toThrow();
		await expect(
			outsider.query(api.studio.published, { promotionId: rows[0]._id })
		).rejects.toThrow();
	}
	expect(await as('subscriberOne').query(api.studio.publishers, {})).toEqual([]);
	expect(
		(await as('northwindDesigner').query(api.studio.publishers, {})).map((p) => p.name)
	).toEqual(['Northwind Coffee']);
});
