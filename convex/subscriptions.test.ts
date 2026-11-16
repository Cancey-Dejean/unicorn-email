import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import { deliver } from './deliveries';
import { publishRevision, storeArtifact } from './promotions';
import schema from './schema';
import { modules } from './test.setup';

async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const designer = await user('designer');
		const subscriber = await user('subscriber');
		await user('other');
		const publisher = (name: string, slug: string, status: Doc<'publishers'>['status']) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status,
				category: 'Home',
				description: 'Test publisher.',
				createdBy: designer
			});
		return {
			designer,
			subscriber,
			northwind: await publisher('Northwind Coffee', 'northwind', 'approved'),
			alderOak: await publisher('Alder & Oak', 'alder-oak', 'approved'),
			pending: await publisher('Pending Press', 'pending-press', 'pending'),
			suspended: await publisher('Suspended Supply', 'suspended-supply', 'suspended')
		};
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	const subscriptions = () => t.run((ctx) => ctx.db.query('subscriptions').collect());
	return { t, as, subscriptions, ...ids };
}

/** A campaign from `publisherId`, ready to deliver. */
async function campaign(
	t: Awaited<ReturnType<typeof seed>>['t'],
	publisherId: Id<'publishers'>,
	createdBy: Id<'users'>,
	title: string
) {
	return await t.run(async (ctx) => {
		const promotionId = await ctx.db.insert('promotions', {
			publisherId,
			title,
			createdBy,
			status: 'active'
		});
		const artifactId = await storeArtifact(ctx, { publisherId, html: `<p>${title}</p>`, css: '' });
		const revisionId = await publishRevision(ctx, {
			promotionId,
			artifactId,
			title,
			preheader: '',
			publishedBy: createdBy
		});
		return await ctx.db.insert('campaigns', {
			publisherId,
			promotionId,
			revisionId,
			createdBy,
			status: 'published',
			idempotencyKey: crypto.randomUUID(),
			audience: 0,
			delivered: 0,
			startedAt: 0
		});
	});
}

/** The `code` of the error `promise` rejects with. */
async function errorCode(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string }>).data.code;
}

describe('follow', () => {
	test('stores when and where the subscriber consented', async () => {
		const { as, subscriptions, subscriber, northwind } = await seed();
		const before = Date.now();

		await as('subscriber').mutation(api.subscriptions.follow, {
			publisherId: northwind,
			source: 'search'
		});

		const [row] = await subscriptions();
		expect(row).toMatchObject({
			subscriberId: subscriber,
			publisherId: northwind,
			source: 'search'
		});
		expect(row.consentedAt).toBeGreaterThanOrEqual(before);
		expect(row).not.toHaveProperty('revokedAt');
	});

	test('records a follow from Brands as coming from there', async () => {
		const { as, subscriptions, northwind } = await seed();
		await as('subscriber').mutation(api.subscriptions.follow, {
			publisherId: northwind,
			source: 'brands'
		});
		expect((await subscriptions())[0]).toMatchObject({ publisherId: northwind, source: 'brands' });
	});

	test('records a follow from a follow link as coming from there (issue 68)', async () => {
		const { as, subscriptions, northwind } = await seed();
		await as('subscriber').mutation(api.subscriptions.follow, {
			publisherId: northwind,
			source: 'follow_link'
		});
		expect((await subscriptions())[0]).toMatchObject({
			publisherId: northwind,
			source: 'follow_link'
		});
	});

	test('following again while subscribed keeps the first consent', async () => {
		const { as, subscriptions, northwind } = await seed();
		const subscriber = as('subscriber');

		await subscriber.mutation(api.subscriptions.follow, {
			publisherId: northwind,
			source: 'onboarding'
		});
		await subscriber.mutation(api.subscriptions.follow, {
			publisherId: northwind,
			source: 'search'
		});

		expect(await subscriptions()).toMatchObject([{ source: 'onboarding' }]);
	});

	test('a publisher that is not approved is not found', async () => {
		const { as, subscriptions, pending, suspended } = await seed();
		for (const publisherId of [pending, suspended]) {
			expect(
				await errorCode(
					as('subscriber').mutation(api.subscriptions.follow, {
						publisherId,
						source: 'publisher_page'
					})
				)
			).toBe('NOT_FOUND');
		}
		expect(await subscriptions()).toEqual([]);
	});

	test('a client cannot claim the seed as its source', async () => {
		const { as, northwind } = await seed();
		await expect(
			as('subscriber').mutation(api.subscriptions.follow, {
				publisherId: northwind,
				// @ts-expect-error `seed` is not a follow source.
				source: 'seed'
			})
		).rejects.toThrow();
	});

	test('requires a signed-in user', async () => {
		const { t, northwind } = await seed();
		expect(
			await errorCode(
				t.mutation(api.subscriptions.follow, { publisherId: northwind, source: 'search' })
			)
		).toBe('UNAUTHENTICATED');
	});
});

describe('unfollow', () => {
	test('revokes consent but keeps what was already delivered', async () => {
		const { t, as, subscriptions, designer, subscriber, northwind } = await seed();
		const client = as('subscriber');
		await client.mutation(api.subscriptions.follow, { publisherId: northwind, source: 'search' });
		const before = await campaign(t, northwind, designer, 'Ethiopia roast');
		await t.run((ctx) => deliver(ctx, { campaignId: before, subscriberId: subscriber }));

		await client.mutation(api.subscriptions.unfollow, { publisherId: northwind });

		expect((await subscriptions())[0].revokedAt).toBeTypeOf('number');
		const inbox = await client.query(api.inbox.list, {
			folder: 'inbox',
			paginationOpts: { numItems: 10, cursor: null }
		});
		expect(inbox.page.map((d) => d.title)).toEqual(['Ethiopia roast']);
	});

	test('stops future deliveries', async () => {
		const { t, as, designer, subscriber, northwind } = await seed();
		const client = as('subscriber');
		await client.mutation(api.subscriptions.follow, { publisherId: northwind, source: 'search' });
		await client.mutation(api.subscriptions.unfollow, { publisherId: northwind });

		const after = await campaign(t, northwind, designer, 'Brewing guide');
		expect(
			await t.run((ctx) => deliver(ctx, { campaignId: after, subscriberId: subscriber }))
		).toBeNull();
	});

	test('following again records a new consent and keeps the revoked one', async () => {
		const { as, subscriptions, northwind } = await seed();
		const client = as('subscriber');
		await client.mutation(api.subscriptions.follow, { publisherId: northwind, source: 'search' });
		await client.mutation(api.subscriptions.unfollow, { publisherId: northwind });
		await client.mutation(api.subscriptions.follow, {
			publisherId: northwind,
			source: 'publisher_page'
		});

		const rows = await subscriptions();
		expect(rows).toHaveLength(2);
		expect(rows[0]).toMatchObject({ source: 'search', revokedAt: expect.any(Number) });
		expect(rows[1]).toMatchObject({ source: 'publisher_page' });
		expect(rows[1]).not.toHaveProperty('revokedAt');
	});

	test('unfollowing a publisher not followed changes nothing', async () => {
		const { as, subscriptions, northwind } = await seed();
		await as('subscriber').mutation(api.subscriptions.unfollow, { publisherId: northwind });
		expect(await subscriptions()).toEqual([]);
	});

	test("does not touch another subscriber's follow", async () => {
		const { as, subscriptions, northwind } = await seed();
		await as('subscriber').mutation(api.subscriptions.follow, {
			publisherId: northwind,
			source: 'search'
		});
		await as('other').mutation(api.subscriptions.unfollow, { publisherId: northwind });
		expect((await subscriptions())[0]).not.toHaveProperty('revokedAt');
	});
});

describe('following', () => {
	test("lists the caller's active follows by name", async () => {
		const { as, northwind, alderOak } = await seed();
		const client = as('subscriber');
		for (const publisherId of [northwind, alderOak]) {
			await client.mutation(api.subscriptions.follow, { publisherId, source: 'onboarding' });
		}
		await as('other').mutation(api.subscriptions.follow, {
			publisherId: northwind,
			source: 'search'
		});

		expect((await client.query(api.subscriptions.following, {})).map((p) => p.name)).toEqual([
			'Alder & Oak',
			'Northwind Coffee'
		]);

		await client.mutation(api.subscriptions.unfollow, { publisherId: alderOak });
		expect(await client.query(api.subscriptions.following, {})).toMatchObject([
			{ _id: northwind, slug: 'northwind', followedAt: expect.any(Number) }
		]);
	});
});

describe('suggested', () => {
	test('lists approved publishers the caller does not follow, by name', async () => {
		const { as, northwind } = await seed();
		const client = as('subscriber');
		expect((await client.query(api.subscriptions.suggested, {})).map((p) => p.name)).toEqual([
			'Alder & Oak',
			'Northwind Coffee'
		]);

		await client.mutation(api.subscriptions.follow, { publisherId: northwind, source: 'search' });
		expect((await client.query(api.subscriptions.suggested, {})).map((p) => p.name)).toEqual([
			'Alder & Oak'
		]);
		expect(await client.query(api.subscriptions.suggested, { limit: 0 })).toEqual([]);
	});
});

describe('discover', () => {
	test('lists unfollowed approved publishers and every approved category', async () => {
		const { as, northwind } = await seed();
		const client = as('subscriber');
		await client.mutation(api.subscriptions.follow, { publisherId: northwind, source: 'discover' });

		const result = await client.query(api.subscriptions.discover, {});
		expect(result.publishers.map((p) => p.name)).toEqual(['Alder & Oak']);
		expect(result.categories).toEqual(['Home']);
	});
});

describe('overview', () => {
	test('lists follows and unfollowed publishers that still have promotions in the inbox', async () => {
		const { t, as, designer, subscriber, northwind, alderOak } = await seed();
		const client = as('subscriber');
		for (const publisherId of [northwind, alderOak]) {
			await client.mutation(api.subscriptions.follow, { publisherId, source: 'discover' });
		}
		const sent = await campaign(t, northwind, designer, 'Ethiopia roast');
		await t.run((ctx) => deliver(ctx, { campaignId: sent, subscriberId: subscriber }));
		await client.mutation(api.subscriptions.unfollow, { publisherId: northwind });

		const rows = await client.query(api.subscriptions.overview, {});
		expect(rows[0]).not.toHaveProperty('lastReceivedAt');
		expect(rows).toMatchObject([
			{ publisher: { name: 'Alder & Oak' }, following: true },
			{
				publisher: { name: 'Northwind Coffee' },
				following: false,
				lastReceivedAt: expect.any(Number)
			}
		]);

		await client.mutation(api.subscriptions.follow, {
			publisherId: northwind,
			source: 'subscriptions'
		});
		const [, again] = await client.query(api.subscriptions.overview, {});
		expect(again.following).toBe(true);
	});

	test('is empty for someone who follows nobody and received nothing', async () => {
		const { as } = await seed();
		expect(await as('other').query(api.subscriptions.overview, {})).toEqual([]);
	});
});
