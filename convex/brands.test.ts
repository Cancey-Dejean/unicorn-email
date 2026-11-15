import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import schema from './schema';
import { modules } from './test.setup';

type PromotionFields = Partial<Pick<Doc<'promotions'>, 'visibility' | 'status'>>;

/**
 * Alder & Oak (approved) with promotions in every state a brand page must tell apart, Birch Lane
 * (approved) with one public email, and a waiting and a suspended publisher that each made one
 * public. A reader follows Alder & Oak.
 */
async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const designer = await ctx.db.insert('users', {
			tokenIdentifier: 'clerk|designer',
			clerkId: 'designer'
		});
		const reader = await ctx.db.insert('users', {
			tokenIdentifier: 'clerk|reader',
			clerkId: 'reader'
		});
		const publisher = (name: string, slug: string, status: Doc<'publishers'>['status']) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status,
				category: name === 'Birch Lane' ? 'Garden' : 'Home',
				description: `${name} makes things.`,
				cadence: 'Weekly',
				createdBy: designer
			});
		const alderOak = await publisher('Alder & Oak', 'alder-oak', 'approved');
		const birchLane = await publisher('Birch Lane', 'birch-lane', 'approved');
		const waiting = await publisher('Copper Pot', 'copper-pot', 'pending');
		const suspended = await publisher('Driftwood', 'driftwood', 'suspended');
		await ctx.db.insert('subscriptions', {
			subscriberId: reader,
			publisherId: alderOak,
			consentedAt: 0,
			source: 'seed'
		});

		let artifacts = 0;
		/** A revision of `promotionId` with its own artifact. */
		const revision = async (
			promotionId: Id<'promotions'>,
			publisherId: Id<'publishers'>,
			title: string,
			{ number = 1, test }: { number?: number; test?: true } = {}
		) => {
			const artifactId = await ctx.db.insert('renderArtifacts', {
				publisherId,
				html: `<h1>${title}</h1>`,
				css: 'h1{color:brown}',
				contentHash: `hash-${artifacts++}`,
				byteSize: 1
			});
			return await ctx.db.insert('publicationRevisions', {
				promotionId,
				publisherId,
				number,
				title,
				preheader: `About ${title}`,
				artifactId,
				publishedBy: designer,
				publishedAt: 1,
				test
			});
		};
		const campaign = (
			promotionId: Id<'promotions'>,
			publisherId: Id<'publishers'>,
			revisionId: Id<'publicationRevisions'>,
			status: Doc<'campaigns'>['status'],
			startedAt: number
		) =>
			ctx.db.insert('campaigns', {
				publisherId,
				promotionId,
				revisionId,
				createdBy: designer,
				status,
				idempotencyKey: crypto.randomUUID(),
				audience: 1,
				delivered: 0,
				startedAt
			});
		/** A promotion that went out at `startedAt` and is current at that revision. */
		const sent = async (
			publisherId: Id<'publishers'>,
			title: string,
			startedAt: number,
			fields: PromotionFields = { visibility: 'public' }
		) => {
			const promotionId = await ctx.db.insert('promotions', {
				publisherId,
				title,
				createdBy: designer,
				status: 'active',
				...fields
			});
			const revisionId = await revision(promotionId, publisherId, title);
			await campaign(promotionId, publisherId, revisionId, 'published', startedAt);
			await ctx.db.patch(promotionId, { currentRevisionId: revisionId });
			return promotionId;
		};

		const walnut = await sent(alderOak, 'The walnut table', 1000);
		const linen = await sent(alderOak, 'Linen season', 2000);
		// A second revision of the walnut table, scheduled and not started: not current yet.
		const nextWalnut = await revision(walnut, alderOak, 'The walnut table, again', { number: 2 });
		await campaign(walnut, alderOak, nextWalnut, 'scheduled', 9000);

		const subscribersOnly = await sent(alderOak, 'For followers', 3000, {});
		const markedSubscribers = await sent(alderOak, 'Also for followers', 3100, {
			visibility: 'subscribers'
		});
		const removed = await sent(alderOak, 'Taken down', 4000, {
			visibility: 'public',
			status: 'removed'
		});
		// Public, but its only send is scheduled and hasn't started.
		const scheduled = await ctx.db.insert('promotions', {
			publisherId: alderOak,
			title: 'Coming soon',
			createdBy: designer,
			status: 'active',
			visibility: 'public'
		});
		await campaign(
			scheduled,
			alderOak,
			await revision(scheduled, alderOak, 'Coming soon'),
			'scheduled',
			9000
		);
		// Public, but only ever test-sent.
		const testOnly = await ctx.db.insert('promotions', {
			publisherId: alderOak,
			title: 'Test only',
			createdBy: designer,
			status: 'active',
			visibility: 'public'
		});
		const testRevision = await revision(testOnly, alderOak, 'Test only', { number: 0, test: true });
		// A promotion never published at all.
		const draft = await ctx.db.insert('promotions', {
			publisherId: alderOak,
			title: 'Draft',
			createdBy: designer,
			status: 'active',
			visibility: 'public'
		});

		const birchEmail = await sent(birchLane, 'Spring bulbs', 1500);
		const waitingEmail = await sent(waiting, 'Copper pans', 1500);
		const suspendedEmail = await sent(suspended, 'Driftwood lamps', 1500);
		return {
			alderOak,
			birchLane,
			walnut,
			linen,
			subscribersOnly,
			markedSubscribers,
			removed,
			scheduled,
			testOnly,
			testRevision,
			draft,
			birchEmail,
			waitingEmail,
			suspendedEmail
		};
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	return { t, as, reader: as('reader'), ...ids };
}

const hidden = [
	'subscribersOnly',
	'markedSubscribers',
	'removed',
	'scheduled',
	'testOnly',
	'draft'
] as const;

describe('brands.list', () => {
	test('signed out: approved brands by name, with public email counts and categories', async () => {
		const { t, alderOak, birchLane } = await seed();
		expect(await t.query(api.brands.list, {})).toEqual({
			brands: [
				{
					brand: {
						_id: alderOak,
						name: 'Alder & Oak',
						slug: 'alder-oak',
						category: 'Home',
						description: 'Alder & Oak makes things.',
						cadence: 'Weekly',
						verified: false
					},
					publicEmails: 2,
					following: false
				},
				{
					brand: {
						_id: birchLane,
						name: 'Birch Lane',
						slug: 'birch-lane',
						category: 'Garden',
						description: 'Birch Lane makes things.',
						cadence: 'Weekly',
						verified: false
					},
					publicEmails: 1,
					following: false
				}
			],
			categories: ['Garden', 'Home']
		});
	});

	test('signed in: says which brands the caller follows', async () => {
		const { reader } = await seed();
		const { brands } = await reader.query(api.brands.list, {});
		expect(brands.map((b) => [b.brand.slug, b.following])).toEqual([
			['alder-oak', true],
			['birch-lane', false]
		]);
	});

	test('a caller whose user row is not created yet follows nobody', async () => {
		const { as } = await seed();
		const { brands } = await as('brand-new').query(api.brands.list, {});
		expect(brands.every((b) => !b.following)).toBe(true);
	});
});

describe('brands.brand', () => {
	test('public, active, sent emails only, newest first, at their current revision', async () => {
		const { t, walnut, linen } = await seed();
		const page = await t.query(api.brands.brand, { slug: 'alder-oak' });
		expect(page?.following).toBe(false);
		expect(page?.emails).toEqual([
			{ _id: linen, title: 'Linen season', preheader: 'About Linen season', publishedAt: 2000 },
			{
				_id: walnut,
				title: 'The walnut table',
				preheader: 'About The walnut table',
				publishedAt: 1000
			}
		]);
	});

	test('signed in: says whether the caller follows', async () => {
		const { reader } = await seed();
		expect((await reader.query(api.brands.brand, { slug: 'alder-oak' }))?.following).toBe(true);
		expect((await reader.query(api.brands.brand, { slug: 'birch-lane' }))?.following).toBe(false);
	});

	test('a brand with no public emails has an empty list', async () => {
		const { t, linen, walnut } = await seed();
		await t.run(async (ctx) => {
			await ctx.db.patch(linen, { visibility: 'subscribers' });
			await ctx.db.patch(walnut, { visibility: 'subscribers' });
		});
		expect((await t.query(api.brands.brand, { slug: 'alder-oak' }))?.emails).toEqual([]);
	});

	test('waiting, suspended and unknown brands are not found', async () => {
		const { t, reader } = await seed();
		for (const slug of ['copper-pot', 'driftwood', 'nobody']) {
			expect(await t.query(api.brands.brand, { slug })).toBeNull();
			expect(await reader.query(api.brands.brand, { slug })).toBeNull();
		}
	});
});

describe('brands.promotion', () => {
	test('a public email resolves to its current revision’s stored artifact, signed out', async () => {
		const { t, walnut } = await seed();
		expect(await t.query(api.brands.promotion, { slug: 'alder-oak', promotionId: walnut })).toEqual(
			{
				brand: expect.objectContaining({ slug: 'alder-oak' }),
				email: {
					_id: walnut,
					title: 'The walnut table',
					preheader: 'About The walnut table',
					publishedAt: 1000
				},
				html: '<h1>The walnut table</h1>',
				css: 'h1{color:brown}'
			}
		);
	});

	test.each(hidden)('%s is not found, even by its ID', async (name) => {
		const fixture = await seed();
		const promotionId = fixture[name];
		for (const caller of [fixture.t, fixture.reader]) {
			expect(
				await caller.query(api.brands.promotion, { slug: 'alder-oak', promotionId })
			).toBeNull();
		}
	});

	test('a public email of a waiting or suspended brand is not found', async () => {
		const { t, waitingEmail, suspendedEmail } = await seed();
		expect(
			await t.query(api.brands.promotion, { slug: 'copper-pot', promotionId: waitingEmail })
		).toBeNull();
		expect(
			await t.query(api.brands.promotion, { slug: 'driftwood', promotionId: suspendedEmail })
		).toBeNull();
	});

	test('another brand’s email under this brand’s slug is not found', async () => {
		const { t, birchEmail, walnut } = await seed();
		expect(
			await t.query(api.brands.promotion, { slug: 'alder-oak', promotionId: birchEmail })
		).toBeNull();
		expect(
			await t.query(api.brands.promotion, { slug: 'birch-lane', promotionId: walnut })
		).toBeNull();
	});

	test('an ID that isn’t a promotion, or isn’t an ID, is not found', async () => {
		const { t, alderOak, testRevision } = await seed();
		for (const promotionId of [alderOak, testRevision, 'not-an-id', '']) {
			expect(await t.query(api.brands.promotion, { slug: 'alder-oak', promotionId })).toBeNull();
		}
	});

	test('a test revision is never shown, even if it were made current', async () => {
		const { t, testOnly, testRevision } = await seed();
		await t.run((ctx) => ctx.db.patch(testOnly, { currentRevisionId: testRevision }));
		expect(
			await t.query(api.brands.promotion, { slug: 'alder-oak', promotionId: testOnly })
		).toBeNull();
		expect((await t.query(api.brands.brand, { slug: 'alder-oak' }))?.emails).toHaveLength(2);
	});

	test('once the scheduled send starts, its revision is what shows', async () => {
		const { t, walnut } = await seed();
		await t.run(async (ctx) => {
			const next = (await ctx.db
				.query('publicationRevisions')
				.withIndex('by_promotion_number', (q) => q.eq('promotionId', walnut).eq('number', 2))
				.unique())!;
			await ctx.db.patch(walnut, { currentRevisionId: next._id });
		});
		const email = await t.query(api.brands.promotion, { slug: 'alder-oak', promotionId: walnut });
		expect(email).toMatchObject({
			email: { title: 'The walnut table, again', publishedAt: 9000 },
			html: '<h1>The walnut table, again</h1>'
		});
	});

	test('making it subscribers only hides it at once', async () => {
		const { t, as, walnut } = await seed();
		await t.run(async (ctx) => {
			const publisherId = (await ctx.db.get(walnut))!.publisherId;
			const userId = (await ctx.db
				.query('users')
				.withIndex('by_token', (q) => q.eq('tokenIdentifier', 'clerk|designer'))
				.unique())!._id;
			await ctx.db.insert('publisherMemberships', { publisherId, userId, role: 'designer' });
		});
		await as('designer').mutation(api.promotions.setVisibility, {
			promotionId: walnut,
			visibility: 'subscribers'
		});
		expect(
			await t.query(api.brands.promotion, { slug: 'alder-oak', promotionId: walnut })
		).toBeNull();
		expect((await t.query(api.brands.list, {})).brands[0]?.publicEmails).toBe(1);
	});
});
