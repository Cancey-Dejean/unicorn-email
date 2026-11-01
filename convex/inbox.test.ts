import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { deliver } from './deliveries';
import { maxUpdate } from './inbox';
import { publishRevision, storeArtifact } from './promotions';
import schema from './schema';
import { recordConsent } from './subscriptions';
import { modules } from './test.setup';

/**
 * Two subscribers who follow two publishers. Each publisher sends `count` campaigns to both,
 * received one minute apart, so newest-first order is predictable.
 */
async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const designer = await user('designer');
		const subscriber = await user('subscriber');
		const other = await user('other');

		let minute = 0;
		const sent: Record<string, Id<'inboxDeliveries'>> = {};
		const publishers: Id<'publishers'>[] = [];
		for (const [name, slug, titles] of [
			['Alder & Oak', 'alder-oak', ['Oak table', 'Walnut chair']],
			['Northwind Coffee', 'northwind', ['Ethiopia roast', 'Brewing guide']]
		] as const) {
			const publisherId = await ctx.db.insert('publishers', {
				name,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Test publisher.',
				createdBy: designer
			});
			publishers.push(publisherId);
			for (const subscriberId of [subscriber, other]) {
				await recordConsent(ctx, { subscriberId, publisherId, source: 'seed' });
			}
			for (const title of titles) {
				const promotionId = await ctx.db.insert('promotions', {
					publisherId,
					title,
					createdBy: designer,
					status: 'active'
				});
				const artifactId = await storeArtifact(ctx, {
					publisherId,
					html: `<h1>${title}</h1>`,
					css: 'h1{margin:0}'
				});
				const revisionId = await publishRevision(ctx, {
					promotionId,
					artifactId,
					title,
					preheader: `About ${title}`,
					publishedBy: designer
				});
				const campaignId = await ctx.db.insert('campaigns', {
					publisherId,
					promotionId,
					revisionId,
					createdBy: designer,
					status: 'published',
					idempotencyKey: crypto.randomUUID(),
					audience: 0,
					delivered: 0,
					startedAt: 0
				});
				minute += 1;
				for (const subscriberId of [subscriber, other]) {
					const id = (await deliver(ctx, { campaignId, subscriberId }))!;
					await ctx.db.patch(id, { receivedAt: minute * 60_000 });
					if (subscriberId === subscriber) sent[title] = id;
				}
			}
		}
		return { subscriber, other, alderOak: publishers[0], northwind: publishers[1], sent };
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	return { t, as, ...ids };
}

const firstPage = { numItems: 20, cursor: null };

/** Titles in a folder for `subscriber`, newest first. */
async function titles(
	client: ReturnType<Awaited<ReturnType<typeof seed>>['as']>,
	folder: 'inbox' | 'unread' | 'favorites' | 'archive',
	publisherId?: Id<'publishers'>
) {
	const result = await client.query(api.inbox.list, {
		folder,
		publisherId,
		paginationOpts: firstPage
	});
	return result.page.map((r) => r.title);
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

describe('list', () => {
	test('shows the caller’s inbox, newest first', async () => {
		const { as } = await seed();
		expect(await titles(as('subscriber'), 'inbox')).toEqual([
			'Brewing guide',
			'Ethiopia roast',
			'Walnut chair',
			'Oak table'
		]);
	});

	test('pages through a folder', async () => {
		const { as } = await seed();
		const first = await as('subscriber').query(api.inbox.list, {
			folder: 'inbox',
			paginationOpts: { numItems: 3, cursor: null }
		});
		const rest = await as('subscriber').query(api.inbox.list, {
			folder: 'inbox',
			paginationOpts: { numItems: 3, cursor: first.continueCursor }
		});
		expect(first.page).toHaveLength(3);
		expect(rest.page.map((r) => r.title)).toEqual(['Oak table']);
		expect(rest.isDone).toBe(true);
	});

	test('filters to one publisher in every folder', async () => {
		const { as, sent, alderOak } = await seed();
		const subscriber = as('subscriber');
		await subscriber.mutation(api.inbox.update, {
			deliveryIds: [sent['Oak table']],
			favorite: true,
			read: true
		});
		await subscriber.mutation(api.inbox.update, {
			deliveryIds: [sent['Brewing guide']],
			favorite: true
		});

		expect(await titles(subscriber, 'inbox', alderOak)).toEqual(['Walnut chair', 'Oak table']);
		expect(await titles(subscriber, 'unread', alderOak)).toEqual(['Walnut chair']);
		expect(await titles(subscriber, 'favorites', alderOak)).toEqual(['Oak table']);
		expect(await titles(subscriber, 'archive', alderOak)).toEqual([]);
	});

	test('keeps a publisher’s favorites newest first when some are archived', async () => {
		const { as, sent, alderOak } = await seed();
		const subscriber = as('subscriber');
		const ids = [sent['Oak table'], sent['Walnut chair']];
		await subscriber.mutation(api.inbox.update, { deliveryIds: ids, favorite: true });
		// The newer one archived: it must still come first.
		await subscriber.mutation(api.inbox.update, {
			deliveryIds: [sent['Walnut chair']],
			archived: true
		});

		expect(await titles(subscriber, 'favorites', alderOak)).toEqual(['Walnut chair', 'Oak table']);
	});

	test('is empty for a signed-in user whose row is still being created', async () => {
		const { as } = await seed();
		const newcomer = as('newcomer');
		expect(
			(await newcomer.query(api.inbox.list, { folder: 'inbox', paginationOpts: firstPage })).page
		).toEqual([]);
		expect(await newcomer.query(api.inbox.counts, {})).toEqual({
			inbox: 0,
			unread: 0,
			favorites: 0,
			archive: 0
		});
	});

	test('requires a signed-in user', async () => {
		const { t } = await seed();
		expect(
			await errorCode(t.query(api.inbox.list, { folder: 'inbox', paginationOpts: firstPage }))
		).toBe('UNAUTHENTICATED');
	});
});

describe('search', () => {
	test('matches title or publisher within the caller’s folder', async () => {
		const { as, sent, northwind } = await seed();
		const subscriber = as('subscriber');
		const find = async (
			text: string,
			folder: 'inbox' | 'unread' | 'favorites' | 'archive',
			publisherId?: Id<'publishers'>
		) =>
			(
				await subscriber.query(api.inbox.search, {
					text,
					folder,
					publisherId,
					paginationOpts: firstPage
				})
			).page.map((r) => r.title);

		expect(await find('walnut', 'inbox')).toEqual(['Walnut chair']);
		expect((await find('northwind', 'inbox')).sort()).toEqual(['Brewing guide', 'Ethiopia roast']);
		expect(await find('alder', 'inbox', northwind)).toEqual([]);

		await subscriber.mutation(api.inbox.update, {
			deliveryIds: [sent['Walnut chair']],
			archived: true
		});
		expect(await find('walnut', 'inbox')).toEqual([]);
		expect(await find('walnut', 'archive')).toEqual(['Walnut chair']);
	});

	test('never returns another subscriber’s deliveries', async () => {
		const { as } = await seed();
		const results = await as('subscriber').query(api.inbox.search, {
			text: 'oak',
			folder: 'inbox',
			paginationOpts: firstPage
		});
		// "Oak table" and "Walnut chair" from Alder & Oak; not the other subscriber's copies.
		expect(results.page.map((r) => r.title).sort()).toEqual(['Oak table', 'Walnut chair']);
	});
});

describe('get', () => {
	test('returns the delivery with the revision it was sent', async () => {
		const { as, sent } = await seed();
		expect(await as('subscriber').query(api.inbox.get, { deliveryId: sent['Oak table'] })).toEqual({
			delivery: expect.objectContaining({ title: 'Oak table', publisherName: 'Alder & Oak' }),
			revisionNumber: 1,
			reported: false,
			publishedAt: expect.any(Number),
			html: '<h1>Oak table</h1>',
			css: 'h1{margin:0}'
		});
	});

	test('another subscriber’s delivery is not found', async () => {
		const { as, sent } = await seed();
		expect(await as('other').query(api.inbox.get, { deliveryId: sent['Oak table'] })).toBeNull();
	});

	test('an ID that is not a delivery is not found', async () => {
		const { as, subscriber } = await seed();
		for (const deliveryId of ['not-an-id', subscriber]) {
			expect(await as('subscriber').query(api.inbox.get, { deliveryId })).toBeNull();
		}
	});

	test('keeps showing the sent revision after the promotion is revised', async () => {
		const { t, as, sent } = await seed();
		await t.run(async (ctx) => {
			const delivery = (await ctx.db.get(sent['Oak table']))!;
			const artifactId = await storeArtifact(ctx, {
				publisherId: delivery.publisherId,
				html: '<h1>Changed</h1>',
				css: ''
			});
			await publishRevision(ctx, {
				promotionId: delivery.promotionId,
				artifactId,
				title: 'Changed',
				preheader: '',
				publishedBy: (await ctx.db.get(delivery.promotionId))!.createdBy
			});
		});
		const reader = await as('subscriber').query(api.inbox.get, { deliveryId: sent['Oak table'] });
		expect(reader).toMatchObject({ revisionNumber: 1, html: '<h1>Oak table</h1>' });
	});
});

describe('update', () => {
	test('read: leaves Unread, stays in Inbox, and can be undone', async () => {
		const { as, sent } = await seed();
		const subscriber = as('subscriber');

		await subscriber.mutation(api.inbox.update, { deliveryIds: [sent['Oak table']], read: true });
		expect(await titles(subscriber, 'unread')).not.toContain('Oak table');
		expect(await titles(subscriber, 'inbox')).toContain('Oak table');

		await subscriber.mutation(api.inbox.update, { deliveryIds: [sent['Oak table']], read: false });
		expect(await titles(subscriber, 'unread')).toContain('Oak table');
	});

	test('favorite: joins Favorites, wherever it is filed', async () => {
		const { as, sent } = await seed();
		const subscriber = as('subscriber');
		const id = sent['Walnut chair'];

		await subscriber.mutation(api.inbox.update, { deliveryIds: [id], favorite: true });
		expect(await titles(subscriber, 'favorites')).toEqual(['Walnut chair']);

		await subscriber.mutation(api.inbox.update, { deliveryIds: [id], archived: true });
		expect(await titles(subscriber, 'favorites')).toEqual(['Walnut chair']);

		await subscriber.mutation(api.inbox.update, { deliveryIds: [id], favorite: false });
		expect(await titles(subscriber, 'favorites')).toEqual([]);
	});

	test('archive: moves between Inbox and Archive, in bulk', async () => {
		const { as, sent } = await seed();
		const subscriber = as('subscriber');
		const ids = [sent['Oak table'], sent['Brewing guide']];

		await subscriber.mutation(api.inbox.update, { deliveryIds: ids, archived: true });
		expect(await titles(subscriber, 'archive')).toEqual(['Brewing guide', 'Oak table']);
		expect(await titles(subscriber, 'inbox')).toEqual(['Ethiopia roast', 'Walnut chair']);
		expect(await titles(subscriber, 'unread')).toEqual(['Ethiopia roast', 'Walnut chair']);

		await subscriber.mutation(api.inbox.update, { deliveryIds: ids, archived: false });
		expect(await titles(subscriber, 'inbox')).toHaveLength(4);
	});

	test('hide: leaves every folder and the reader, but the record stays', async () => {
		const { t, as, sent } = await seed();
		const subscriber = as('subscriber');
		const id = sent['Oak table'];
		await subscriber.mutation(api.inbox.update, { deliveryIds: [id], favorite: true });

		await subscriber.mutation(api.inbox.update, { deliveryIds: [id], hidden: true });

		for (const folder of ['inbox', 'unread', 'favorites', 'archive'] as const) {
			expect(await titles(subscriber, folder)).not.toContain('Oak table');
		}
		expect(await subscriber.query(api.inbox.get, { deliveryId: id })).toBeNull();
		expect(await t.run((ctx) => ctx.db.get(id))).toMatchObject({ hidden: true });
	});

	test('changes only the flags passed', async () => {
		const { t, as, sent } = await seed();
		const id = sent['Oak table'];
		await as('subscriber').mutation(api.inbox.update, { deliveryIds: [id], favorite: true });
		await as('subscriber').mutation(api.inbox.update, { deliveryIds: [id], read: true });
		expect(await t.run((ctx) => ctx.db.get(id))).toMatchObject({
			read: true,
			favorite: true,
			archived: false
		});
	});

	test('another subscriber’s delivery is not found, and nothing changes', async () => {
		const { t, as, sent } = await seed();
		const code = await errorCode(
			as('other').mutation(api.inbox.update, {
				deliveryIds: [sent['Oak table']],
				archived: true
			})
		);
		expect(code).toBe('NOT_FOUND');
		expect(await t.run((ctx) => ctx.db.get(sent['Oak table']))).toMatchObject({ archived: false });
	});

	test('a batch with one foreign delivery changes none of them', async () => {
		const { t, as, sent } = await seed();
		const otherDelivery = await t.run(async (ctx) => {
			const other = await ctx.db
				.query('users')
				.withIndex('by_token', (q) => q.eq('tokenIdentifier', 'clerk|other'))
				.unique();
			return (await ctx.db
				.query('inboxDeliveries')
				.withIndex('by_subscriber_received', (q) => q.eq('subscriberId', other!._id))
				.first())!._id;
		});

		const code = await errorCode(
			as('subscriber').mutation(api.inbox.update, {
				deliveryIds: [sent['Oak table'], otherDelivery],
				read: true
			})
		);
		expect(code).toBe('NOT_FOUND');
		expect(await t.run((ctx) => ctx.db.get(sent['Oak table']))).toMatchObject({ read: false });
	});

	test(`refuses more than ${maxUpdate} deliveries at once`, async () => {
		const { as, sent } = await seed();
		const code = await errorCode(
			as('subscriber').mutation(api.inbox.update, {
				deliveryIds: Array.from({ length: maxUpdate + 1 }, () => sent['Oak table']),
				read: true
			})
		);
		expect(code).toBe('TOO_MANY');
	});
});

describe('counts', () => {
	test('counts each folder, leaving out hidden deliveries', async () => {
		const { as, sent } = await seed();
		const subscriber = as('subscriber');
		await subscriber.mutation(api.inbox.update, {
			deliveryIds: [sent['Oak table']],
			archived: true,
			favorite: true
		});
		await subscriber.mutation(api.inbox.update, {
			deliveryIds: [sent['Walnut chair']],
			read: true
		});
		await subscriber.mutation(api.inbox.update, {
			deliveryIds: [sent['Brewing guide']],
			hidden: true
		});

		expect(await subscriber.query(api.inbox.counts, {})).toEqual({
			inbox: 2,
			unread: 1,
			favorites: 1,
			archive: 1
		});
		expect(await as('other').query(api.inbox.counts, {})).toEqual({
			inbox: 4,
			unread: 4,
			favorites: 0,
			archive: 0
		});
	});
});

describe('neighbors', () => {
	test('places a delivery in its folder with previous and next', async () => {
		const { as, sent } = await seed();
		expect(
			await as('subscriber').query(api.inbox.neighbors, {
				deliveryId: sent['Ethiopia roast'],
				folder: 'inbox'
			})
		).toEqual({
			position: 2,
			total: 4,
			previousId: sent['Brewing guide'],
			nextId: sent['Walnut chair']
		});
	});

	test('keeps the place of a delivery that just left the folder', async () => {
		const { as, sent } = await seed();
		const subscriber = as('subscriber');
		await subscriber.mutation(api.inbox.update, {
			deliveryIds: [sent['Ethiopia roast']],
			read: true
		});
		expect(
			await subscriber.query(api.inbox.neighbors, {
				deliveryId: sent['Ethiopia roast'],
				folder: 'unread'
			})
		).toEqual({
			position: 2,
			total: 4,
			previousId: sent['Brewing guide'],
			nextId: sent['Walnut chair']
		});
	});

	test('pages within one publisher', async () => {
		const { as, sent, alderOak } = await seed();
		expect(
			await as('subscriber').query(api.inbox.neighbors, {
				deliveryId: sent['Walnut chair'],
				folder: 'inbox',
				publisherId: alderOak
			})
		).toEqual({ position: 1, total: 2, previousId: null, nextId: sent['Oak table'] });
	});

	test('another subscriber’s delivery is not found', async () => {
		const { as, sent } = await seed();
		expect(
			await as('other').query(api.inbox.neighbors, {
				deliveryId: sent['Oak table'],
				folder: 'inbox'
			})
		).toBeNull();
	});
});
