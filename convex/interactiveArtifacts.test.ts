import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test, vi } from 'vite-plus/test';
import type { RegistryEntry } from '../lib/interactive/registry';
import { publishRevision, storeArtifact, storeInteractiveArtifact } from './promotions';
import schema from './schema';
import { modules } from './test.setup';

// Storing interactive artifacts (ADR-004, issue 76): the HTML keeps its slots, the manifest is
// checked against the registry, and a revision's static artifact stays its fallback. The real
// registry has no components yet, so this replaces it with a fixture.

vi.mock('../lib/interactive/registry', () => {
	const base = {
		engagement: ['opened'],
		fallback: '',
		motion: '',
		libraries: [],
		review: { by: 'us', on: '2026-11-29', link: 'https://example.com' }
	};
	return {
		registry: [
			{
				...base,
				name: 'countdown',
				version: '1.0.0',
				props: {
					type: 'object',
					fields: {
						label: { type: 'text', maxLength: 40 },
						note: { type: 'richText', maxLength: 200 }
					},
					optional: ['note']
				}
			},
			{
				...base,
				name: 'countdown',
				version: '0.9.0',
				props: { type: 'object', fields: {} },
				withdrawn: { on: '2026-11-29', reason: 'loops on a past date' }
			}
		] satisfies RegistryEntry[]
	};
});

const countdown = { name: 'countdown', version: '1.0.0', props: { label: 'Sale ends' } };
const slotted = '<h1>Sale</h1><unicorn-slot></unicorn-slot>';

async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const designer = await ctx.db.insert('users', {
			tokenIdentifier: 'clerk|designer',
			clerkId: 'designer'
		});
		const publisher = (name: string) =>
			ctx.db.insert('publishers', {
				name,
				slug: name.toLowerCase(),
				status: 'approved',
				category: 'Home',
				description: 'Test publisher.',
				createdBy: designer
			});
		const publisherId = await publisher('Oak');
		const otherPublisherId = await publisher('Elm');
		const promotionId = await ctx.db.insert('promotions', {
			publisherId,
			title: 'Sale',
			createdBy: designer,
			status: 'active'
		});
		return { designer, publisherId, otherPublisherId, promotionId };
	});
	return { t, ...ids };
}

async function errorOf(promise: Promise<unknown>) {
	const error = await promise.catch((caught: unknown) => caught);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string; problems?: string[]; field?: string }>).data;
}

describe('storeInteractiveArtifact', () => {
	test('stores sanitized HTML with its slots, and the checked manifest', async () => {
		const { t, publisherId } = await seed();
		await t.run(async (ctx) => {
			const id = await storeInteractiveArtifact(ctx, {
				publisherId,
				html: '<h1 onclick="x()">Sale</h1><unicorn-slot data-x="1">old</unicorn-slot>',
				css: 'h1{margin:0}',
				manifest: [{ ...countdown, props: { label: 'Ends', note: '<b onclick="x()">Soon</b>' } }]
			});
			const artifact = await ctx.db.get(id);
			expect(artifact).toMatchObject({
				html: slotted,
				css: 'h1{margin:0}',
				manifest: [{ ...countdown, props: { label: 'Ends', note: '<b>Soon</b>' } }]
			});
			expect(artifact?.byteSize).toBe(
				slotted.length + 'h1{margin:0}'.length + JSON.stringify(artifact?.manifest).length
			);
		});
	});

	test('identical content is stored once per publisher, and never shared with a static one', async () => {
		const { t, publisherId, otherPublisherId } = await seed();
		await t.run(async (ctx) => {
			const content = { html: slotted, css: '', manifest: [countdown] };
			const first = await storeInteractiveArtifact(ctx, { publisherId, ...content });
			expect(await storeInteractiveArtifact(ctx, { publisherId, ...content })).toBe(first);
			expect(
				await storeInteractiveArtifact(ctx, { publisherId: otherPublisherId, ...content })
			).not.toBe(first);
			const otherManifest = [{ ...countdown, props: { label: 'Other' } }];
			expect(
				await storeInteractiveArtifact(ctx, { publisherId, ...content, manifest: otherManifest })
			).not.toBe(first);
			const staticOne = await storeArtifact(ctx, { publisherId, html: slotted, css: '' });
			expect(staticOne).not.toBe(first);
			expect(await ctx.db.get(staticOne)).toMatchObject({ html: '<h1>Sale</h1>' });
			expect((await ctx.db.get(staticOne))?.manifest).toBeUndefined();
		});
	});

	test.each([
		[[], 'An interactive promotion needs at least one component'],
		[
			[countdown, countdown],
			'The HTML has 1 <unicorn-slot> element, but the manifest lists 2 components'
		],
		[[{ ...countdown, name: 'carousel' }], 'Component 1 (carousel@1.0.0) isn’t in the registry'],
		[
			[{ name: 'countdown', version: '0.9.0', props: {} }],
			'Component 1 (countdown@0.9.0) was withdrawn: loops on a past date'
		],
		[
			[{ ...countdown, props: { label: 'x', script: 'alert(1)' } }],
			'Component 1 (countdown): props.script isn’t a field'
		]
	])('refuses manifest %o and stores nothing', async (manifest, problem) => {
		const { t, publisherId } = await seed();
		await t.run(async (ctx) => {
			const data = await errorOf(
				storeInteractiveArtifact(ctx, { publisherId, html: slotted, css: '', manifest })
			);
			expect(data).toEqual({ code: 'INVALID_MANIFEST', problems: [problem] });
			expect(await ctx.db.query('renderArtifacts').collect()).toEqual([]);
		});
	});
});

describe('publishRevision with an interactive artifact', () => {
	test('the static artifact is the fallback, and the interactive one is kept beside it', async () => {
		const { t, designer, publisherId, promotionId } = await seed();
		await t.run(async (ctx) => {
			const fallback = await storeArtifact(ctx, { publisherId, html: '<h1>Sale</h1>', css: '' });
			const interactive = await storeInteractiveArtifact(ctx, {
				publisherId,
				html: slotted,
				css: '',
				manifest: [countdown]
			});
			const revisionId = await publishRevision(ctx, {
				promotionId,
				artifactId: fallback,
				interactiveArtifactId: interactive,
				title: 'Sale',
				preheader: '',
				publishedBy: designer
			});
			expect(await ctx.db.get(revisionId)).toMatchObject({
				artifactId: fallback,
				interactiveArtifactId: interactive
			});
		});
	});

	test('a static revision has no interactive artifact', async () => {
		const { t, designer, publisherId, promotionId } = await seed();
		await t.run(async (ctx) => {
			const artifactId = await storeArtifact(ctx, { publisherId, html: '<p>Hi</p>', css: '' });
			const revisionId = await publishRevision(ctx, {
				promotionId,
				artifactId,
				title: 'Sale',
				preheader: '',
				publishedBy: designer
			});
			expect(await ctx.db.get(revisionId)).not.toHaveProperty('interactiveArtifactId');
		});
	});

	test('an interactive artifact can never be the static one, and a static one never the interactive', async () => {
		const { t, designer, publisherId, promotionId } = await seed();
		await t.run(async (ctx) => {
			const fallback = await storeArtifact(ctx, { publisherId, html: '<h1>Sale</h1>', css: '' });
			const interactive = await storeInteractiveArtifact(ctx, {
				publisherId,
				html: slotted,
				css: '',
				manifest: [countdown]
			});
			const revision = { promotionId, title: 'Sale', preheader: '', publishedBy: designer };
			expect(await errorOf(publishRevision(ctx, { ...revision, artifactId: interactive }))).toEqual(
				{ code: 'INVALID', field: 'artifactId' }
			);
			expect(
				await errorOf(
					publishRevision(ctx, {
						...revision,
						artifactId: fallback,
						interactiveArtifactId: fallback
					})
				)
			).toEqual({ code: 'INVALID', field: 'interactiveArtifactId' });
			expect(await ctx.db.query('publicationRevisions').collect()).toEqual([]);
		});
	});

	test("another publisher's interactive artifact is not found", async () => {
		const { t, designer, publisherId, otherPublisherId, promotionId } = await seed();
		await t.run(async (ctx) => {
			const fallback = await storeArtifact(ctx, { publisherId, html: '<h1>Sale</h1>', css: '' });
			const theirs = await storeInteractiveArtifact(ctx, {
				publisherId: otherPublisherId,
				html: slotted,
				css: '',
				manifest: [countdown]
			});
			expect(
				await errorOf(
					publishRevision(ctx, {
						promotionId,
						artifactId: fallback,
						interactiveArtifactId: theirs,
						title: 'Sale',
						preheader: '',
						publishedBy: designer
					})
				)
			).toEqual({ code: 'NOT_FOUND' });
		});
	});
});
