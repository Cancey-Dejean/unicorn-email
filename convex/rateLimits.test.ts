import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { maxAssetBytes, maxPublisherAssetBytes, maxPublisherAssets } from './lib/assets';
import { rateLimits, spendRate, type RateLimitedAction } from './lib/rateLimits';
import { publishRevision, storeArtifact } from './promotions';
import schema from './schema';
import { modules } from './test.setup';

const hour = 60 * 60_000;
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);

beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});

/** Alder & Oak with a designer, a follower with one delivery of its promotion, and a template. */
async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const designer = await user('designer');
		const subscriber = await user('subscriber');
		const publisher = (name: string, slug: string) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Test publisher.',
				createdBy: designer
			});
		const alderOak = await publisher('Alder & Oak', 'alder-oak');
		const northwind = await publisher('Northwind Coffee', 'northwind');
		await ctx.db.insert('publisherMemberships', {
			publisherId: alderOak,
			userId: designer,
			role: 'designer'
		});
		const delivery = async (title: string) => {
			const promotionId = await ctx.db.insert('promotions', {
				publisherId: alderOak,
				title,
				createdBy: designer,
				status: 'active'
			});
			const artifactId = await storeArtifact(ctx, {
				publisherId: alderOak,
				html: `<p>${title}</p>`,
				css: ''
			});
			const revisionId = await publishRevision(ctx, {
				promotionId,
				artifactId,
				title,
				preheader: '',
				publishedBy: designer
			});
			return await ctx.db.insert('inboxDeliveries', {
				subscriberId: subscriber,
				publisherId: alderOak,
				promotionId,
				revisionId,
				receivedAt: Date.now(),
				title,
				preheader: '',
				publisherName: 'Alder & Oak',
				searchText: title,
				read: false,
				favorite: false,
				archived: false,
				hidden: false
			});
		};
		return {
			designer,
			subscriber,
			alderOak,
			northwind,
			first: await delivery('First'),
			second: await delivery('Second')
		};
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	const designer = as('designer');
	const templateId = await designer.mutation(api.templates.create, {
		publisherId: ids.alderOak,
		name: 'Seasonal'
	});
	/** Uses up the whole allowance of `action` for `subject`. */
	const exhaust = (action: RateLimitedAction, subject: string) =>
		t.run(async (ctx) => {
			const key = `${action}:${subject}`;
			const row = await ctx.db
				.query('rateLimits')
				.withIndex('by_key', (q) => q.eq('key', key))
				.unique();
			const fullAt = Date.now() + rateLimits[action].window;
			if (row) await ctx.db.patch(row._id, { fullAt });
			else await ctx.db.insert('rateLimits', { key, fullAt });
		});
	/** Stores bytes as an upload would, returning the storage ID. */
	const upload = (bytes: Uint8Array<ArrayBuffer> = png) =>
		t.run((ctx) => ctx.storage.store(new Blob([bytes], { type: 'image/png' })));
	return {
		t,
		as,
		...ids,
		designerClient: designer,
		subscriberClient: as('subscriber'),
		templateId,
		exhaust,
		upload
	};
}

type Refusal = { code: string; action?: string; limit?: number; retryAt?: number };

/** What `promise` was refused with, or null if it wasn't. */
const refusal = (promise: Promise<unknown>) =>
	promise.then(
		() => null,
		(e: unknown) => (e instanceof ConvexError ? (e.data as Refusal) : { code: String(e) })
	);

describe('spendRate', () => {
	test('allows the limit at once, then one more each time one comes back', async () => {
		const { t } = await seed();
		const spend = () => t.run((ctx) => spendRate(ctx, 'report', 'someone'));
		const { limit, window } = rateLimits.report;
		for (let i = 0; i < limit; i++) await spend();

		const refused = await refusal(spend());
		expect(refused).toMatchObject({ code: 'RATE_LIMITED', action: 'report', limit });
		expect(refused!.retryAt).toBeGreaterThan(Date.now());
		expect(refused!.retryAt).toBeLessThanOrEqual(Date.now() + window / limit + 1);
		// Being refused doesn't count, however often.
		expect(await refusal(spend())).toEqual(refused);

		vi.setSystemTime(refused!.retryAt!);
		await spend();
		expect((await refusal(spend()))?.code).toBe('RATE_LIMITED');

		vi.setSystemTime(Date.now() + window);
		for (let i = 0; i < limit; i++) await spend();
	});

	test('each action and subject has its own allowance, in one row', async () => {
		const { t, exhaust } = await seed();
		await exhaust('report', 'someone');
		const spend = (action: RateLimitedAction, subject: string) =>
			t.run((ctx) => spendRate(ctx, action, subject));
		expect((await refusal(spend('report', 'someone')))?.code).toBe('RATE_LIMITED');
		await spend('report', 'someone else');
		await spend('follow', 'someone');
		await spend('follow', 'someone');
		const rows = await t.run((ctx) => ctx.db.query('rateLimits').collect());
		expect(rows.filter((row) => row.key === 'follow:someone')).toHaveLength(1);
	});
});

describe('follows', () => {
	test('new follows are limited; following again and unfollowing never are', async () => {
		const { t, subscriberClient, subscriber, alderOak, northwind, exhaust } = await seed();
		const follow = (publisherId: Id<'publishers'>) =>
			subscriberClient.mutation(api.subscriptions.follow, { publisherId, source: 'brands' });
		await follow(alderOak);
		await exhaust('follow', subscriber);

		await follow(alderOak);
		expect((await refusal(follow(northwind)))?.action).toBe('follow');
		await subscriberClient.mutation(api.subscriptions.unfollow, { publisherId: alderOak });
		expect((await refusal(follow(alderOak)))?.action).toBe('follow');

		const rows = await t.run((ctx) => ctx.db.query('subscriptions').collect());
		expect(rows).toHaveLength(1);
		expect(rows[0].revokedAt).toBeDefined();
	});
});

describe('reports', () => {
	test('new reports are limited per subscriber; reporting again never is', async () => {
		const { t, subscriberClient, subscriber, first, second, exhaust } = await seed();
		const report = (deliveryId: Id<'inboxDeliveries'>) =>
			subscriberClient.mutation(api.inbox.report, { deliveryId, reason: 'Other' });
		await report(first);
		await exhaust('report', subscriber);

		await report(first);
		expect((await refusal(report(second)))?.action).toBe('report');
		expect(await t.run((ctx) => ctx.db.query('promotionReports').collect())).toHaveLength(1);
	});
});

describe('saves', () => {
	const source = { html: '<p>x</p>', css: '' };

	test('autosaves are limited per member and write nothing when refused', async () => {
		const { t, designerClient, designer, templateId, exhaust } = await seed();
		await exhaust('autosave', designer);
		const refused = await refusal(
			designerClient.mutation(api.templates.autosave, {
				templateId,
				expectedVersion: 1,
				...source
			})
		);
		expect(refused?.action).toBe('autosave');
		expect((await t.run((ctx) => ctx.db.get(templateId)))?.version).toBe(1);

		// A named save has its own allowance.
		await designerClient.mutation(api.templates.save, {
			templateId,
			expectedVersion: 1,
			note: 'Named',
			...source
		});
	});

	test('a save that loses to a newer version isn’t counted', async () => {
		const { designerClient, designer, templateId, exhaust } = await seed();
		await exhaust('autosave', designer);
		const result = await designerClient.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 99,
			...source
		});
		expect(result.status).toBe('conflict');
	});

	test('named saves and restores share a limit, as each adds a revision', async () => {
		const { t, designerClient, designer, templateId, exhaust } = await seed();
		const revisionId = await t.run(
			async (ctx) =>
				(await ctx.db
					.query('templateRevisions')
					.withIndex('by_template_number', (q) => q.eq('templateId', templateId))
					.first())!._id
		);
		// Restoring a copy of what is there is a no-op, so make the working copy differ.
		await t.run(async (ctx) => {
			await ctx.db.patch(templateId, { html: '<p>Changed</p>' });
		});
		await exhaust('saveVersion', designer);
		expect(
			(
				await refusal(
					designerClient.mutation(api.templates.save, {
						templateId,
						expectedVersion: 1,
						note: 'Named',
						...source
					})
				)
			)?.action
		).toBe('saveVersion');
		expect(
			(
				await refusal(
					designerClient.mutation(api.templates.restore, {
						templateId,
						revisionId,
						expectedVersion: 1
					})
				)
			)?.action
		).toBe('saveVersion');
	});

	test('new templates, copies and promotions share a limit', async () => {
		const { designerClient, designer, alderOak, templateId, exhaust } = await seed();
		await exhaust('createTemplate', designer);
		for (const attempt of [
			designerClient.mutation(api.templates.create, { publisherId: alderOak, name: 'New' }),
			designerClient.mutation(api.templates.duplicate, { templateId }),
			designerClient.mutation(api.templates.startPromotion, { templateId, title: 'Autumn' })
		]) {
			expect((await refusal(attempt))?.action).toBe('createTemplate');
		}
	});
});

describe('uploads', () => {
	test('upload URLs are limited per publisher', async () => {
		const { designerClient, alderOak, exhaust } = await seed();
		await designerClient.mutation(api.assets.generateUploadUrl, { publisherId: alderOak });
		await exhaust('upload', alderOak);
		expect(
			(
				await refusal(
					designerClient.mutation(api.assets.generateUploadUrl, { publisherId: alderOak })
				)
			)?.action
		).toBe('upload');
	});

	/** Assets of Alder & Oak adding up to `size` bytes, without the files. */
	const fill = (
		{ t, upload, alderOak, designer }: Awaited<ReturnType<typeof seed>>,
		count: number,
		size: number
	) =>
		upload().then((storageId) =>
			t.run(async (ctx) => {
				for (let i = 0; i < count; i++) {
					await ctx.db.insert('assets', {
						publisherId: alderOak,
						storageId,
						name: `Asset ${i}`,
						contentType: 'image/png',
						size,
						createdBy: designer
					});
				}
			})
		);

	test('a file that would go over the byte quota is refused and deleted', async () => {
		const fixture = await seed();
		const { t, designerClient, alderOak, upload } = fixture;
		await fill(fixture, 1, maxPublisherAssetBytes - png.length + 1);
		const storageId = await upload();
		const refused = await refusal(
			designerClient.action(api.assets.register, {
				publisherId: alderOak,
				storageId,
				name: 'One too many'
			})
		);
		expect(refused).toEqual({ code: 'QUOTA_EXCEEDED', limit: maxPublisherAssetBytes });
		expect(await t.run((ctx) => ctx.storage.getUrl(storageId))).toBeNull();
	});

	test('a file that just fits is taken; a full publisher gets no upload URL', async () => {
		const fixture = await seed();
		const { designerClient, alderOak, upload } = fixture;
		await fill(fixture, 1, maxPublisherAssetBytes - png.length);
		await designerClient.action(api.assets.register, {
			publisherId: alderOak,
			storageId: await upload(),
			name: 'Just fits'
		});
		expect(
			(
				await refusal(
					designerClient.mutation(api.assets.generateUploadUrl, { publisherId: alderOak })
				)
			)?.code
		).toBe('QUOTA_EXCEEDED');
	});

	test('the number of assets is capped however small they are', async () => {
		const fixture = await seed();
		await fill(fixture, maxPublisherAssets, 1);
		expect(
			(
				await refusal(
					fixture.designerClient.mutation(api.assets.generateUploadUrl, {
						publisherId: fixture.alderOak
					})
				)
			)?.code
		).toBe('QUOTA_EXCEEDED');
	});

	test('another publisher’s assets don’t count', async () => {
		const fixture = await seed();
		const { t, designerClient, alderOak, northwind, designer, upload } = fixture;
		const storageId = await upload();
		await t.run((ctx) =>
			ctx.db.insert('assets', {
				publisherId: northwind,
				storageId,
				name: 'Theirs',
				contentType: 'image/png',
				size: maxPublisherAssetBytes,
				createdBy: designer
			})
		);
		await designerClient.mutation(api.assets.generateUploadUrl, { publisherId: alderOak });
	});

	test('the quota holds room for a whole file', () => {
		expect(maxPublisherAssetBytes).toBeGreaterThan(maxAssetBytes);
	});
});

describe('removeOrphanFiles', () => {
	test('deletes day-old files that never became assets, and nothing else', async () => {
		const { t, designerClient, alderOak, upload } = await seed();
		const asset = await designerClient.action(api.assets.register, {
			publisherId: alderOak,
			storageId: await upload(),
			name: 'Kept'
		});
		const orphan = await upload();
		vi.setSystemTime(Date.now() + 25 * hour);
		const recent = await upload();

		await t.mutation(internal.assets.removeOrphanFiles, {});

		const exists = (storageId: Id<'_storage'>) => t.run((ctx) => ctx.storage.getUrl(storageId));
		expect(await exists(orphan)).toBeNull();
		expect(await exists(recent)).not.toBeNull();
		const kept = await t.run((ctx) => ctx.db.get(asset._id));
		expect(await exists(kept!.storageId)).not.toBeNull();
	});
});
