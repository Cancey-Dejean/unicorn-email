import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { maxAssetBytes, sniffImageType } from './lib/assets';
import { publishRevision, storeArtifact } from './promotions';
import schema from './schema';
import { modules } from './test.setup';

const png = new Uint8Array([
	0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 73, 72, 68, 82
]);
const gif = new TextEncoder().encode('GIF89a\x01\x00\x01\x00');
const webp = new Uint8Array([
	...new TextEncoder().encode('RIFF'),
	0,
	0,
	0,
	0,
	...new TextEncoder().encode('WEBPVP8 ')
]);
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16]);

/** Alder & Oak with a designer, Birch Lane with its own, and a subscriber. */
async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const designer = await user('designer');
		const otherDesigner = await user('other-designer');
		await user('subscriber');
		const publisher = (name: string, slug: string, createdBy: Id<'users'>) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Test publisher.',
				createdBy
			});
		const alderOak = await publisher('Alder & Oak', 'alder-oak', designer);
		const birchLane = await publisher('Birch Lane', 'birch-lane', otherDesigner);
		await ctx.db.insert('publisherMemberships', {
			publisherId: alderOak,
			userId: designer,
			role: 'designer'
		});
		await ctx.db.insert('publisherMemberships', {
			publisherId: birchLane,
			userId: otherDesigner,
			role: 'designer'
		});
		return { alderOak, birchLane, designer };
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	/** Stores bytes as an upload would, returning the storage ID. */
	const upload = (bytes: Uint8Array<ArrayBuffer>, type = 'image/png') =>
		t.run((ctx) => ctx.storage.store(new Blob([bytes], { type })));
	return { t, as, upload, ...ids };
}

const code = (error: unknown) => (error instanceof ConvexError ? error.data.code : String(error));
const failure = (promise: Promise<unknown>) => promise.then(() => 'succeeded', code);

describe('sniffImageType', () => {
	test('reads the type from the bytes', () => {
		expect(sniffImageType(png)).toBe('image/png');
		expect(sniffImageType(jpeg)).toBe('image/jpeg');
		expect(sniffImageType(gif)).toBe('image/gif');
		expect(sniffImageType(webp)).toBe('image/webp');
		expect(
			sniffImageType(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'))
		).toBeNull();
		expect(sniffImageType(new TextEncoder().encode('<!doctype html><script>'))).toBeNull();
	});
});

describe('register', () => {
	test('a member’s image becomes an asset, with a stable URL', async () => {
		const { as, upload, alderOak } = await seed();
		const storageId = await upload(png);
		const asset = await as('designer').action(api.assets.register, {
			publisherId: alderOak,
			storageId,
			name: '  hero.png '
		});
		expect(asset).toMatchObject({
			name: 'hero.png',
			contentType: 'image/png',
			size: png.byteLength,
			url: `/assets/${asset._id}`
		});
		expect(await as('designer').query(api.assets.list, { publisherId: alderOak })).toEqual([
			{ ...asset, usedIn: 0, published: false, inPromotion: false }
		]);
	});

	test('the type comes from the bytes, not the type the browser claimed', async () => {
		const { t, as, upload, alderOak } = await seed();
		const asImage = await upload(
			new TextEncoder().encode('<html><script>alert(1)</script>'),
			'image/png'
		);
		expect(
			await failure(
				as('designer').action(api.assets.register, {
					publisherId: alderOak,
					storageId: asImage,
					name: 'x'
				})
			)
		).toBe('UNSUPPORTED_TYPE');
		// A refused file is deleted.
		expect(await t.run((ctx) => ctx.storage.get(asImage))).toBeNull();

		const svg = await upload(
			new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'),
			'image/svg+xml'
		);
		expect(
			await failure(
				as('designer').action(api.assets.register, {
					publisherId: alderOak,
					storageId: svg,
					name: 'x'
				})
			)
		).toBe('UNSUPPORTED_TYPE');

		const labelledText = await upload(gif, 'text/plain');
		expect(
			await as('designer').action(api.assets.register, {
				publisherId: alderOak,
				storageId: labelledText,
				name: 'x'
			})
		).toMatchObject({ contentType: 'image/gif' });
	});

	test('an oversized file is refused and deleted', async () => {
		const { t, as, upload, alderOak } = await seed();
		const big = new Uint8Array(maxAssetBytes + 1);
		big.set(png);
		const storageId = await upload(big);
		expect(
			await failure(
				as('designer').action(api.assets.register, { publisherId: alderOak, storageId, name: 'x' })
			)
		).toBe('TOO_LARGE');
		expect(await t.run((ctx) => ctx.storage.get(storageId))).toBeNull();
	});

	test('a file can be registered once, by one publisher', async () => {
		const { as, upload, alderOak, birchLane } = await seed();
		const storageId = await upload(png);
		await as('designer').action(api.assets.register, {
			publisherId: alderOak,
			storageId,
			name: 'x'
		});
		expect(
			await failure(
				as('other-designer').action(api.assets.register, {
					publisherId: birchLane,
					storageId,
					name: 'x'
				})
			)
		).toBe('ALREADY_REGISTERED');
	});
});

describe('ownership', () => {
	test('only members of the publisher can upload, list or delete its assets', async () => {
		const { as, upload, alderOak } = await seed();
		const storageId = await upload(png);
		const asset = await as('designer').action(api.assets.register, {
			publisherId: alderOak,
			storageId,
			name: 'x'
		});

		for (const person of ['other-designer', 'subscriber']) {
			expect(
				await failure(as(person).mutation(api.assets.generateUploadUrl, { publisherId: alderOak }))
			).toBe('FORBIDDEN');
			expect(
				await failure(
					as(person).action(api.assets.register, {
						publisherId: alderOak,
						storageId: await upload(png),
						name: 'x'
					})
				)
			).toBe('FORBIDDEN');
			expect(await failure(as(person).query(api.assets.list, { publisherId: alderOak }))).toBe(
				'FORBIDDEN'
			);
			expect(await failure(as(person).mutation(api.assets.remove, { assetId: asset._id }))).toBe(
				'FORBIDDEN'
			);
		}
		expect(await as('designer').query(api.assets.list, { publisherId: alderOak })).toHaveLength(1);
	});
});

describe('serving and deleting', () => {
	test('the URL serves the file with safe headers; unknown IDs are not found', async () => {
		const { t, as, upload, alderOak } = await seed();
		const asset = await as('designer').action(api.assets.register, {
			publisherId: alderOak,
			storageId: await upload(png),
			name: 'x'
		});
		const response = await t.fetch(asset.url);
		expect(response.status).toBe(200);
		expect(new Uint8Array(await response.arrayBuffer())).toEqual(png);
		const header = (name: string) => response.headers.get(name);
		expect(header('content-type')).toBe('image/png');
		expect(header('x-content-type-options')).toBe('nosniff');
		expect(header('content-security-policy')).toBe("default-src 'none'; sandbox");
		expect(header('cache-control')).toBe('public, max-age=31536000, immutable');
		expect((await t.fetch('/assets/not-an-id')).status).toBe(404);
	});

	test('an asset a published promotion shows can’t be deleted; others can', async () => {
		const { t, as, upload, alderOak, designer } = await seed();
		const used = await as('designer').action(api.assets.register, {
			publisherId: alderOak,
			storageId: await upload(png),
			name: 'used'
		});
		const unused = await as('designer').action(api.assets.register, {
			publisherId: alderOak,
			storageId: await upload(png),
			name: 'unused'
		});
		await t.run(async (ctx) => {
			const promotionId = await ctx.db.insert('promotions', {
				publisherId: alderOak,
				title: 'Autumn',
				createdBy: designer,
				status: 'active'
			});
			const artifactId = await storeArtifact(ctx, {
				publisherId: alderOak,
				html: `<img src="https://site.example${used.url}" alt="Table">`,
				css: ''
			});
			await publishRevision(ctx, {
				promotionId,
				artifactId,
				title: 'Autumn',
				preheader: '',
				publishedBy: designer
			});
		});

		// The list says where each is used: the published one, and a draft using the other.
		await t.run((ctx) =>
			ctx.db.insert('templates', {
				publisherId: alderOak,
				name: 'Draft',
				html: `<img src="${unused.url}" alt="">`,
				css: '',
				version: 1,
				createdBy: designer,
				updatedBy: designer,
				updatedAt: 0
			})
		);
		const listed = await as('designer').query(api.assets.list, { publisherId: alderOak });
		expect(listed.map((a) => [a.name, a.usedIn, a.published])).toEqual([
			['unused', 1, false],
			['used', 0, true]
		]);
		// A gallery template isn't a promotion.
		expect(listed.map((a) => a.inPromotion)).toEqual([false, true]);

		expect(await failure(as('designer').mutation(api.assets.remove, { assetId: used._id }))).toBe(
			'IN_USE'
		);
		await as('designer').mutation(api.assets.remove, { assetId: unused._id });
		expect((await t.fetch(unused.url)).status).toBe(404);
		expect(
			(await as('designer').query(api.assets.list, { publisherId: alderOak })).map((a) => a.name)
		).toEqual(['used']);
	});

	test('an image only a component shows counts as used, in a draft and once published', async () => {
		const { t, as, upload, alderOak, designer } = await seed();
		const image = await as('designer').action(api.assets.register, {
			publisherId: alderOak,
			storageId: await upload(png),
			name: 'card'
		});
		const manifest = [
			{
				name: 'carousel',
				version: '1.0.0',
				props: { slides: [{ image: `https://site.example${image.url}` }] }
			}
		];
		const html = '<unicorn-slot></unicorn-slot>';
		await t.run((ctx) =>
			ctx.db.insert('templates', {
				publisherId: alderOak,
				name: 'Draft',
				html,
				css: '',
				interactive: { manifest, fallbackHtml: '' },
				version: 1,
				createdBy: designer,
				updatedBy: designer,
				updatedAt: 0
			})
		);
		const use = async () =>
			(await as('designer').query(api.assets.list, { publisherId: alderOak })).map((a) => [
				a.usedIn,
				a.published
			]);
		expect(await use()).toEqual([[1, false]]);
		await t.run((ctx) =>
			ctx.db.insert('renderArtifacts', {
				publisherId: alderOak,
				html,
				css: '',
				manifest,
				contentHash: 'hash',
				byteSize: 1
			})
		);
		expect(await use()).toEqual([[1, true]]);
		expect(await failure(as('designer').mutation(api.assets.remove, { assetId: image._id }))).toBe(
			'IN_USE'
		);
	});

	test('lists the promotions that use an image, and which part of each does', async () => {
		const { t, as, upload, alderOak, designer } = await seed();
		const image = await as('designer').action(api.assets.register, {
			publisherId: alderOak,
			storageId: await upload(png),
			name: 'table'
		});
		const shows = `<img src="https://site.example${image.url}" alt="Table">`;
		const used = () => as('designer').query(api.assets.promotions, { assetId: image._id });
		expect(await used()).toEqual([]);

		await t.run(async (ctx) => {
			const promotion = async (title: string, versions: string[], draft: string) => {
				const promotionId = await ctx.db.insert('promotions', {
					publisherId: alderOak,
					title,
					createdBy: designer,
					status: 'active'
				});
				for (const html of versions) {
					const artifactId = await storeArtifact(ctx, { publisherId: alderOak, html, css: '' });
					await publishRevision(ctx, {
						promotionId,
						artifactId,
						title,
						preheader: '',
						publishedBy: designer
					});
				}
				await ctx.db.insert('templates', {
					publisherId: alderOak,
					promotionId,
					name: title,
					html: draft,
					css: '',
					version: 1,
					createdBy: designer,
					updatedBy: designer,
					updatedAt: 0
				});
			};
			await promotion('Sent', [shows], shows);
			await promotion('Replaced', [shows, '<p>New</p>'], '<p>New</p>');
			await promotion('Draft', [], shows);
			await promotion('Added since', ['<p>Old</p>'], shows);
			await promotion('Without it', ['<p>Old</p>'], '<p>Old</p>');
		});
		const rows = await used();
		expect(rows.map((r) => [r.title, r.where])).toEqual([
			['Added since', 'draft'],
			['Draft', 'draft'],
			['Replaced', 'earlier'],
			['Sent', 'current']
		]);
		expect(rows.every((r) => r.draftId !== undefined)).toBe(true);

		for (const person of ['subscriber', 'other-designer']) {
			expect(await failure(as(person).query(api.assets.promotions, { assetId: image._id }))).toBe(
				'FORBIDDEN'
			);
		}
	});
});
