import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import type { Id } from './_generated/dataModel';
import { deliver } from './deliveries';
import { maxSourceLength } from './lib/templateLimits';
import { publishRevision, storeArtifact } from './promotions';
import schema from './schema';
import { activeSubscription, recordConsent } from './subscriptions';
import { modules } from './test.setup';

async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const publisher = (name: string, slug: string, createdBy: Id<'users'>) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Solid wood furniture.',
				createdBy
			});

		const designer = await user('designer');
		const subscriber = await user('subscriber');
		const other = await user('other');
		const publisherA = await publisher('Alder & Oak', 'alder-oak', designer);
		const publisherB = await publisher('Birch Lane', 'birch-lane', designer);
		const promotion = await ctx.db.insert('promotions', {
			publisherId: publisherA,
			title: 'Autumn table',
			createdBy: designer,
			status: 'active'
		});
		return { designer, subscriber, other, publisherA, publisherB, promotion };
	});
	return { t, ...ids };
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

describe('recordConsent', () => {
	test('following twice keeps one subscription and its original consent', async () => {
		const { t, subscriber, publisherA } = await seed();

		const rows = await t.run(async (ctx) => {
			const args = { subscriberId: subscriber, publisherId: publisherA } as const;
			const first = await recordConsent(ctx, { ...args, source: 'publisher_page' });
			const second = await recordConsent(ctx, { ...args, source: 'search' });
			expect(second).toBe(first);
			return await ctx.db.query('subscriptions').collect();
		});

		expect(rows).toMatchObject([{ source: 'publisher_page' }]);
		expect(rows[0]).not.toHaveProperty('revokedAt');
		expect(rows[0].consentedAt).toBeTypeOf('number');
	});

	test('following again after unfollowing adds a new consent and keeps the revoked one', async () => {
		const { t, subscriber, publisherA } = await seed();

		await t.run(async (ctx) => {
			const args = { subscriberId: subscriber, publisherId: publisherA } as const;
			const first = await recordConsent(ctx, { ...args, source: 'onboarding' });
			await ctx.db.patch(first, { revokedAt: Date.now() });
			expect(await activeSubscription(ctx, subscriber, publisherA)).toBeNull();

			const second = await recordConsent(ctx, { ...args, source: 'search' });
			expect(second).not.toBe(first);
			expect((await activeSubscription(ctx, subscriber, publisherA))?._id).toBe(second);
			expect(await ctx.db.query('subscriptions').collect()).toHaveLength(2);
		});
	});

	test('a subscription to one publisher is not a subscription to another', async () => {
		const { t, subscriber, publisherA, publisherB } = await seed();

		await t.run(async (ctx) => {
			await recordConsent(ctx, {
				subscriberId: subscriber,
				publisherId: publisherA,
				source: 'seed'
			});
			expect(await activeSubscription(ctx, subscriber, publisherB)).toBeNull();
		});
	});
});

describe('storeArtifact', () => {
	test("stores a publisher's identical content once, with its hash and size", async () => {
		const { t, publisherA, publisherB } = await seed();

		await t.run(async (ctx) => {
			const content = { html: '<h1>Café</h1>', css: 'h1{color:red}' };
			const first = await storeArtifact(ctx, { publisherId: publisherA, ...content });
			const again = await storeArtifact(ctx, { publisherId: publisherA, ...content });
			const otherPublisher = await storeArtifact(ctx, { publisherId: publisherB, ...content });

			expect(again).toBe(first);
			expect(otherPublisher).not.toBe(first);
			expect(await ctx.db.get(first)).toMatchObject({
				contentHash: expect.stringMatching(/^[0-9a-f]{64}$/),
				byteSize: 14 + 13
			});
		});
	});

	test('content that differs only in where html ends and css begins is not shared', async () => {
		const { t, publisherA } = await seed();

		await t.run(async (ctx) => {
			const a = await storeArtifact(ctx, { publisherId: publisherA, html: 'ab', css: 'c' });
			const b = await storeArtifact(ctx, { publisherId: publisherA, html: 'a', css: 'bc' });
			expect(b).not.toBe(a);
		});
	});

	test('stores only sanitized content (issue 44)', async () => {
		const { t, publisherA } = await seed();

		await t.run(async (ctx) => {
			const artifactId = await storeArtifact(ctx, {
				publisherId: publisherA,
				html: '<p onclick="alert(1)">Hi</p><script>alert(1)</script><a href="javascript:x">x</a>',
				css: '@import url(https://evil.example/x.css);\np { color: red }'
			});
			expect(await ctx.db.get(artifactId)).toMatchObject({
				html: '<p>Hi</p><a>x</a>',
				css: 'p{color:red}'
			});
		});
	});

	test('refuses oversized content and stores nothing', async () => {
		const { t, publisherA } = await seed();

		await t.run(async (ctx) => {
			const error = await storeArtifact(ctx, {
				publisherId: publisherA,
				html: 'x'.repeat(maxSourceLength + 1),
				css: ''
			}).catch((caught: unknown) => caught);
			expect(error).toBeInstanceOf(ConvexError);
			expect((error as ConvexError<{ code: string }>).data.code).toBe('TOO_LARGE');
			expect(await ctx.db.query('renderArtifacts').collect()).toEqual([]);
		});
	});

	test('nothing else writes render artifacts', () => {
		const sources = import.meta.glob<string>(['./*.ts', './lib/**/*.ts', '!./**/*.test.ts'], {
			query: '?raw',
			import: 'default',
			eager: true
		});
		const writers = Object.entries(sources)
			.filter(([, source]) => /(insert|patch|replace)\(\s*'renderArtifacts'/.test(source))
			.map(([path]) => path);
		expect(writers).toEqual(['./promotions.ts']);
	});
});

describe('publishRevision', () => {
	test('numbers revisions in order and leaves earlier ones unchanged', async () => {
		const { t, designer, publisherA, promotion } = await seed();

		await t.run(async (ctx) => {
			const artifactId = await storeArtifact(ctx, { publisherId: publisherA, html: 'v1', css: '' });
			const first = await publishRevision(ctx, {
				promotionId: promotion,
				artifactId,
				title: 'First',
				preheader: 'One',
				publishedBy: designer
			});
			const before = await ctx.db.get(first);

			const nextArtifact = await storeArtifact(ctx, {
				publisherId: publisherA,
				html: 'v2',
				css: ''
			});
			const second = await publishRevision(ctx, {
				promotionId: promotion,
				artifactId: nextArtifact,
				title: 'Second',
				preheader: 'Two',
				publishedBy: designer
			});

			expect(await ctx.db.get(first)).toEqual(before);
			expect(before?.number).toBe(1);
			expect((await ctx.db.get(second))?.number).toBe(2);
			expect((await ctx.db.get(promotion))?.currentRevisionId).toBe(second);
		});
	});

	test("refuses another publisher's artifact", async () => {
		const { t, designer, publisherB, promotion } = await seed();

		const code = await errorCode(
			t.run(async (ctx) => {
				const artifactId = await storeArtifact(ctx, {
					publisherId: publisherB,
					html: 'x',
					css: ''
				});
				await publishRevision(ctx, {
					promotionId: promotion,
					artifactId,
					title: 'Borrowed',
					preheader: '',
					publishedBy: designer
				});
			})
		);

		expect(code).toBe('NOT_FOUND');
		expect(await t.run((ctx) => ctx.db.query('publicationRevisions').collect())).toEqual([]);
	});
});

/** A published revision of the seed promotion and a campaign sending it. */
async function campaign(t: Awaited<ReturnType<typeof seed>>) {
	return await t.t.run(async (ctx) => {
		const artifactId = await storeArtifact(ctx, {
			publisherId: t.publisherA,
			html: '<p>Oak</p>',
			css: ''
		});
		const revisionId = await publishRevision(ctx, {
			promotionId: t.promotion,
			artifactId,
			title: 'The autumn table',
			preheader: 'Made to order',
			publishedBy: t.designer
		});
		return await ctx.db.insert('campaigns', {
			publisherId: t.publisherA,
			promotionId: t.promotion,
			revisionId,
			createdBy: t.designer,
			status: 'published',
			idempotencyKey: crypto.randomUUID(),
			audience: 0,
			delivered: 0,
			startedAt: 0
		});
	});
}

describe('deliver', () => {
	test('delivers once per campaign and subscriber, however often it runs', async () => {
		const fixture = await seed();
		const { t, subscriber, publisherA } = fixture;
		const campaignId = await campaign(fixture);

		const deliveries = await t.run(async (ctx) => {
			await recordConsent(ctx, {
				subscriberId: subscriber,
				publisherId: publisherA,
				source: 'seed'
			});
			const first = await deliver(ctx, { campaignId, subscriberId: subscriber });
			const retry = await deliver(ctx, { campaignId, subscriberId: subscriber });
			expect(retry).toBe(first);
			return await ctx.db.query('inboxDeliveries').collect();
		});

		expect(deliveries).toMatchObject([
			{
				subscriberId: subscriber,
				publisherId: publisherA,
				title: 'The autumn table',
				preheader: 'Made to order',
				publisherName: 'Alder & Oak',
				searchText: 'The autumn table Alder & Oak',
				read: false,
				favorite: false,
				archived: false,
				hidden: false
			}
		]);
	});

	test('delivers nothing to someone who does not follow the publisher', async () => {
		const fixture = await seed();
		const { t, subscriber, other, publisherA } = fixture;
		const campaignId = await campaign(fixture);

		await t.run(async (ctx) => {
			const revoked = await recordConsent(ctx, {
				subscriberId: subscriber,
				publisherId: publisherA,
				source: 'search'
			});
			await ctx.db.patch(revoked, { revokedAt: Date.now() });

			expect(await deliver(ctx, { campaignId, subscriberId: subscriber })).toBeNull();
			expect(await deliver(ctx, { campaignId, subscriberId: other })).toBeNull();
			expect(await ctx.db.query('inboxDeliveries').collect()).toEqual([]);
		});
	});

	test('pins the revision sent, so a later revision does not change the delivery', async () => {
		const fixture = await seed();
		const { t, subscriber, designer, publisherA, promotion } = fixture;
		const campaignId = await campaign(fixture);

		await t.run(async (ctx) => {
			await recordConsent(ctx, {
				subscriberId: subscriber,
				publisherId: publisherA,
				source: 'seed'
			});
			const deliveryId = await deliver(ctx, { campaignId, subscriberId: subscriber });
			const sent = (await ctx.db.get(campaignId))?.revisionId;

			const artifactId = await storeArtifact(ctx, { publisherId: publisherA, html: 'v2', css: '' });
			await publishRevision(ctx, {
				promotionId: promotion,
				artifactId,
				title: 'Revised',
				preheader: '',
				publishedBy: designer
			});

			expect(await ctx.db.get(deliveryId!)).toMatchObject({
				revisionId: sent,
				title: 'The autumn table'
			});
		});
	});

	test("search finds a subscriber's deliveries by title or publisher, and only theirs", async () => {
		const fixture = await seed();
		const { t, subscriber, other, publisherA } = fixture;
		const campaignId = await campaign(fixture);

		await t.run(async (ctx) => {
			for (const subscriberId of [subscriber, other]) {
				await recordConsent(ctx, { subscriberId, publisherId: publisherA, source: 'seed' });
				await deliver(ctx, { campaignId, subscriberId });
			}
			const search = (text: string) =>
				ctx.db
					.query('inboxDeliveries')
					.withSearchIndex('search_title_publisher', (q) =>
						q.search('searchText', text).eq('subscriberId', subscriber).eq('hidden', false)
					)
					.collect();

			for (const text of ['autumn', 'Alder']) {
				expect(await search(text)).toMatchObject([{ subscriberId: subscriber }]);
			}
			expect(await search('birch')).toEqual([]);
		});
	});
});
