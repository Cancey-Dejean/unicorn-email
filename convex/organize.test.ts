import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { deliver } from './deliveries';
import { maxLabels, maxViews } from './lib/organize';
import { publishRevision, storeArtifact } from './promotions';
import schema from './schema';
import { modules } from './test.setup';

// Inbox organization (issue 72): labels, saved views and muting a publisher.

async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const designer = await user('designer');
		const subscriber = await user('subscriber');
		const other = await user('other');
		const publisher = (name: string, slug: string) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Test publisher.',
				createdBy: designer
			});
		const northwind = await publisher('Northwind Coffee', 'northwind');
		const alderOak = await publisher('Alder & Oak', 'alder-oak');
		for (const subscriberId of [subscriber, other]) {
			for (const publisherId of [northwind, alderOak]) {
				await ctx.db.insert('subscriptions', {
					subscriberId,
					publisherId,
					consentedAt: 0,
					source: 'brands'
				});
			}
		}
		return { designer, subscriber, other, northwind, alderOak };
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	return { t, as, ...ids };
}

type Seeded = Awaited<ReturnType<typeof seed>>;

/** Publishes a promotion from `publisherId` and delivers it to `to` (the subscriber by default). */
async function arrive(
	{ t, designer, subscriber }: Seeded,
	publisherId: Id<'publishers'>,
	title: string,
	to: Id<'users'> = subscriber
) {
	return (await t.run(async (ctx) => {
		const promotionId = await ctx.db.insert('promotions', {
			publisherId,
			title,
			createdBy: designer,
			status: 'active'
		});
		const artifactId = await storeArtifact(ctx, { publisherId, html: `<p>${title}</p>`, css: '' });
		const revisionId = await publishRevision(ctx, {
			promotionId,
			artifactId,
			title,
			preheader: '',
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
		return await deliver(ctx, { campaignId, subscriberId: to });
	}))!;
}

async function errorCode(promise: Promise<unknown>) {
	try {
		await promise;
	} catch (error) {
		if (error instanceof ConvexError) return (error.data as { code: string }).code;
		throw error;
	}
	throw new Error('Expected an error');
}

const page = { numItems: 25, cursor: null };
const titles = (result: { page: { title: string }[] }) => result.page.map((r) => r.title);

describe('labels', () => {
	test('are the caller’s own, named once, in turn-taking colours', async () => {
		const s = await seed();
		const me = s.as('subscriber');
		const coffee = await me.mutation(api.labels.create, { name: '  Coffee  ' });
		await me.mutation(api.labels.create, { name: 'Gift ideas' });
		expect(await me.query(api.labels.list, {})).toMatchObject([
			{ _id: coffee, name: 'Coffee', color: 'sky' },
			{ name: 'Gift ideas', color: 'amber' }
		]);
		expect(await errorCode(me.mutation(api.labels.create, { name: 'coffee' }))).toBe('DUPLICATE');
		expect(await errorCode(me.mutation(api.labels.create, { name: ' ' }))).toBe('INVALID_NAME');
		expect(await errorCode(me.mutation(api.labels.create, { name: 'x'.repeat(31) }))).toBe(
			'INVALID_NAME'
		);
		// Someone else sees none of them, and can't change them.
		expect(await s.as('other').query(api.labels.list, {})).toEqual([]);
		expect(
			await errorCode(s.as('other').mutation(api.labels.update, { labelId: coffee, name: 'Mine' }))
		).toBe('NOT_FOUND');
		expect(await errorCode(s.as('other').mutation(api.labels.remove, { labelId: coffee }))).toBe(
			'NOT_FOUND'
		);
	});

	test('stop at the limit', async () => {
		const s = await seed();
		const me = s.as('subscriber');
		for (let i = 0; i < maxLabels; i++) await me.mutation(api.labels.create, { name: `L${i}` });
		expect(await errorCode(me.mutation(api.labels.create, { name: 'One more' }))).toBe('TOO_MANY');
	});

	test('go on and off promotions, which stay in their folder', async () => {
		const s = await seed();
		const me = s.as('subscriber');
		const guji = await arrive(s, s.northwind, 'Guji');
		const table = await arrive(s, s.alderOak, 'Autumn table');
		const coffee = await me.mutation(api.labels.create, { name: 'Coffee' });

		await me.mutation(api.labels.apply, { deliveryIds: [guji, table], labelId: coffee, on: true });
		// Applying twice doesn't double up.
		await me.mutation(api.labels.apply, { deliveryIds: [guji], labelId: coffee, on: true });
		const inbox = await me.query(api.inbox.list, { folder: 'inbox', paginationOpts: page });
		expect(inbox.page.map((r) => r.labelIds)).toEqual([[coffee], [coffee]]);

		await me.mutation(api.labels.apply, { deliveryIds: [table], labelId: coffee, on: false });
		expect(
			titles(
				await me.query(api.inbox.list, { folder: 'inbox', labelId: coffee, paginationOpts: page })
			)
		).toEqual(['Guji']);
		// Archived, it leaves Inbox's label list and shows in Archive's.
		await me.mutation(api.inbox.update, { deliveryIds: [guji], archived: true });
		expect(
			titles(
				await me.query(api.inbox.list, { folder: 'inbox', labelId: coffee, paginationOpts: page })
			)
		).toEqual([]);
		expect(
			titles(
				await me.query(api.inbox.list, { folder: 'archive', labelId: coffee, paginationOpts: page })
			)
		).toEqual(['Guji']);
	});

	test('can’t touch someone else’s promotions, or use someone else’s label', async () => {
		const s = await seed();
		const mine = await arrive(s, s.northwind, 'Guji');
		const theirs = await arrive(s, s.northwind, 'Guji', s.other);
		const coffee = await s.as('subscriber').mutation(api.labels.create, { name: 'Coffee' });
		const theirLabel = await s.as('other').mutation(api.labels.create, { name: 'Theirs' });
		expect(
			await errorCode(
				s.as('subscriber').mutation(api.labels.apply, {
					deliveryIds: [mine, theirs],
					labelId: coffee,
					on: true
				})
			)
		).toBe('NOT_FOUND');
		expect(
			await errorCode(
				s.as('subscriber').mutation(api.labels.apply, {
					deliveryIds: [mine],
					labelId: theirLabel,
					on: true
				})
			)
		).toBe('NOT_FOUND');
		// Nothing changed, and listing by someone else's label shows nothing.
		expect(
			(await s.as('subscriber').query(api.inbox.list, { folder: 'inbox', paginationOpts: page }))
				.page[0].labelIds
		).toEqual([]);
		expect(
			titles(
				await s.as('subscriber').query(api.inbox.list, {
					folder: 'inbox',
					labelId: theirLabel,
					paginationOpts: page
				})
			)
		).toEqual([]);
	});

	test('deleting one takes it off promotions and out of views', async () => {
		const s = await seed();
		const me = s.as('subscriber');
		const guji = await arrive(s, s.northwind, 'Guji');
		const coffee = await me.mutation(api.labels.create, { name: 'Coffee' });
		await me.mutation(api.labels.apply, { deliveryIds: [guji], labelId: coffee, on: true });
		const viewId = await me.mutation(api.views.create, {
			name: 'Coffee',
			folder: 'inbox',
			q: '',
			labelId: coffee
		});
		await me.mutation(api.labels.remove, { labelId: coffee });
		expect(await me.query(api.labels.list, {})).toEqual([]);
		const [row] = (await me.query(api.inbox.list, { folder: 'inbox', paginationOpts: page })).page;
		expect(row.title).toBe('Guji');
		expect(row.labelIds).toEqual([]);
		const [view] = await me.query(api.views.list, {});
		expect(view._id).toBe(viewId);
		expect(view.labelId).toBeUndefined();
	});
});

describe('filters', () => {
	test('unread narrows any folder, and search with a label', async () => {
		const s = await seed();
		const me = s.as('subscriber');
		const guji = await arrive(s, s.northwind, 'Guji harvest');
		await arrive(s, s.northwind, 'Brewing guide');
		const sale = await arrive(s, s.alderOak, 'Harvest sale');
		await me.mutation(api.inbox.update, { deliveryIds: [guji], read: true, favorite: true });
		await me.mutation(api.inbox.update, { deliveryIds: [sale], favorite: true });

		expect(
			titles(
				await me.query(api.inbox.list, { folder: 'favorites', unread: true, paginationOpts: page })
			)
		).toEqual(['Harvest sale']);

		const label = await me.mutation(api.labels.create, { name: 'Keep' });
		await me.mutation(api.labels.apply, { deliveryIds: [guji, sale], labelId: label, on: true });
		const searched = await me.query(api.inbox.search, {
			text: 'harvest',
			folder: 'inbox',
			labelId: label,
			paginationOpts: page
		});
		expect(titles(searched).sort()).toEqual(['Guji harvest', 'Harvest sale']);
		const unreadOnly = await me.query(api.inbox.search, {
			text: 'harvest',
			folder: 'inbox',
			unread: true,
			paginationOpts: page
		});
		expect(titles(unreadOnly)).toEqual(['Harvest sale']);

		// The reader's previous / next follow the same filters.
		const position = await me.query(api.inbox.neighbors, {
			deliveryId: sale,
			folder: 'inbox',
			labelId: label
		});
		expect(position).toMatchObject({ position: 1, total: 2, nextId: guji });
	});
});

describe('saved views', () => {
	test('keep a search with filters, are the caller’s own, and stop at the limit', async () => {
		const s = await seed();
		const me = s.as('subscriber');
		const viewId = await me.mutation(api.views.create, {
			name: 'Northwind, unread',
			folder: 'inbox',
			q: '  guji ',
			publisherId: s.northwind,
			unread: true
		});
		expect(await me.query(api.views.list, {})).toMatchObject([
			{ _id: viewId, name: 'Northwind, unread', folder: 'inbox', q: 'guji', unread: true }
		]);
		expect(await s.as('other').query(api.views.list, {})).toEqual([]);
		expect(await errorCode(s.as('other').mutation(api.views.remove, { viewId }))).toBe('NOT_FOUND');

		// A label must be theirs, and a publisher one they follow.
		const theirLabel = await s.as('other').mutation(api.labels.create, { name: 'Theirs' });
		expect(
			await errorCode(
				me.mutation(api.views.create, { name: 'X', folder: 'inbox', q: '', labelId: theirLabel })
			)
		).toBe('NOT_FOUND');
		await me.mutation(api.subscriptions.unfollow, { publisherId: s.alderOak });
		expect(
			await errorCode(
				me.mutation(api.views.create, {
					name: 'X',
					folder: 'inbox',
					q: '',
					publisherId: s.alderOak
				})
			)
		).toBe('NOT_FOUND');

		for (let i = 1; i < maxViews; i++) {
			await me.mutation(api.views.create, { name: `View ${i}`, folder: 'inbox', q: `${i}` });
		}
		expect(
			await errorCode(me.mutation(api.views.create, { name: 'One more', folder: 'inbox', q: '' }))
		).toBe('TOO_MANY');
		await me.mutation(api.views.remove, { viewId });
		expect(await me.query(api.views.list, {})).toHaveLength(maxViews - 1);
	});
});

describe('mute', () => {
	test('sends new promotions to Archive, keeps the follow, and moves nothing already here', async () => {
		const s = await seed();
		const me = s.as('subscriber');
		await arrive(s, s.northwind, 'Before');
		await me.mutation(api.subscriptions.setMuted, { publisherId: s.northwind, muted: true });
		await arrive(s, s.northwind, 'While muted');

		expect(
			titles(await me.query(api.inbox.list, { folder: 'inbox', paginationOpts: page }))
		).toEqual(['Before']);
		const archived = await me.query(api.inbox.list, { folder: 'archive', paginationOpts: page });
		expect(titles(archived)).toEqual(['While muted']);
		expect(archived.page[0].read).toBe(false);

		const northwind = (await me.query(api.subscriptions.overview, {})).find(
			(row) => row.publisher.name === 'Northwind Coffee'
		);
		expect(northwind).toMatchObject({ following: true, muted: true });

		await me.mutation(api.subscriptions.setMuted, { publisherId: s.northwind, muted: false });
		await arrive(s, s.northwind, 'After');
		expect(
			titles(await me.query(api.inbox.list, { folder: 'inbox', paginationOpts: page }))
		).toEqual(['After', 'Before']);
	});

	test('needs a follow, and following again starts unmuted', async () => {
		const s = await seed();
		const me = s.as('subscriber');
		await me.mutation(api.subscriptions.setMuted, { publisherId: s.northwind, muted: true });
		await me.mutation(api.subscriptions.unfollow, { publisherId: s.northwind });
		expect(
			await errorCode(
				me.mutation(api.subscriptions.setMuted, { publisherId: s.northwind, muted: true })
			)
		).toBe('NOT_FOLLOWING');
		await me.mutation(api.subscriptions.follow, { publisherId: s.northwind, source: 'brands' });
		const northwind = (await me.query(api.subscriptions.overview, {})).find(
			(row) => row.publisher.name === 'Northwind Coffee'
		);
		expect(northwind?.muted).toBe(false);
	});
});

describe('what a device may keep offline (issue 73)', () => {
	test('stillHere keeps the caller’s own, readable deliveries only', async () => {
		const seeded = await seed();
		const { t, as, northwind, alderOak, other } = seeded;
		const kept = await arrive(seeded, northwind, 'Kept');
		const hidden = await arrive(seeded, northwind, 'Hidden');
		const takenDown = await arrive(seeded, alderOak, 'Taken down');
		const theirs = await arrive(seeded, northwind, 'Theirs', other);
		await t.run(async (ctx) => {
			await ctx.db.patch(hidden, { hidden: true });
			const delivery = await ctx.db.get(takenDown);
			await ctx.db.patch(delivery!.promotionId, { status: 'removed' });
		});

		const here = await as('subscriber').query(api.inbox.stillHere, {
			deliveryIds: [kept, hidden, takenDown, theirs, 'not-an-id', kept]
		});
		expect(here).toEqual([kept]);
	});

	test('stillHere refuses an unbounded list', async () => {
		const { as } = await seed();
		const many = Array.from({ length: 701 }, (_, i) => `id-${i}`);
		expect(
			await errorCode(as('subscriber').query(api.inbox.stillHere, { deliveryIds: many }))
		).toBe('TOO_MANY');
	});
});
