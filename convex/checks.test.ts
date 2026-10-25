import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { assertPublishable } from './checks';
import { tailwindImport } from './lib/tailwind';
import schema from './schema';
import { modules } from './test.setup';

const site = 'https://site.example';
// As on a deployment, where asset URLs are absolute.
beforeEach(() => {
	vi.stubEnv('CONVEX_SITE_URL', site);
});
afterEach(() => {
	vi.unstubAllEnvs();
});

async function withTemplate(html: string, css: string) {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const designer = await ctx.db.insert('users', { tokenIdentifier: 'clerk|d', clerkId: 'd' });
		const publisherId = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Test publisher.',
			createdBy: designer
		});
		const storageId = await ctx.storage.store(new Blob([new Uint8Array([0x89, 0x50])]));
		const assetId = await ctx.db.insert('assets', {
			publisherId,
			storageId,
			name: 'kept.png',
			contentType: 'image/png',
			size: 2,
			createdBy: designer
		});
		const templateId = await ctx.db.insert('templates', {
			publisherId,
			name: 'Draft',
			html: html.replaceAll('{kept}', assetId),
			css,
			version: 1,
			createdBy: designer,
			updatedBy: designer,
			updatedAt: 0
		});
		return { templateId, assetId };
	});
	return { t, ...ids };
}

const levels = async (t: ReturnType<typeof convexTest>, templateId: Id<'templates'>) =>
	Object.fromEntries(
		(await t.action(internal.checks.forTemplate, { templateId })).map((c) => [c.id, c.level])
	);

describe('checks on the server', () => {
	test('uploaded images are found by ID; a missing one blocks publishing', async () => {
		const { t, templateId } = await withTemplate(
			`<img src="${site}/assets/{kept}" alt="Kept">\n<img src="${site}/assets/gone" alt="Gone">`,
			''
		);
		const checks = await t.action(internal.checks.forTemplate, { templateId });
		expect(checks.find((c) => c.id === 'assets')).toMatchObject({
			level: 'blocking',
			places: [{ language: 'html', line: 2 }]
		});
		expect(() => assertPublishable(checks)).toThrow(ConvexError);
		try {
			assertPublishable(checks);
		} catch (error) {
			expect((error as ConvexError<{ code: string; blocking: string[] }>).data).toEqual({
				code: 'CHECKS_FAILED',
				blocking: ['1 image is missing']
			});
		}
	});

	test('warnings don’t stop publishing', async () => {
		const { t, templateId } = await withTemplate(
			`<a>Shop</a><img src="${site}/assets/{kept}">`,
			''
		);
		const checks = await t.action(internal.checks.forTemplate, { templateId });
		expect(Object.fromEntries(checks.map((c) => [c.id, c.level]))).toMatchObject({
			links: 'warning',
			alt: 'warning',
			assets: 'pass'
		});
		expect(() => assertPublishable(checks)).not.toThrow();
	});

	test('Tailwind is compiled as publishing will; @plugin blocks', async () => {
		const ok = await withTemplate('<p class="text-fuchsia-700">Hi</p>', tailwindImport);
		expect(await levels(ok.t, ok.templateId)).toMatchObject({ tailwind: 'pass', styles: 'pass' });

		const broken = await withTemplate('<p>Hi</p>', `${tailwindImport}\n@plugin "x";`);
		expect(await levels(broken.t, broken.templateId)).toMatchObject({ tailwind: 'blocking' });
	});
});
