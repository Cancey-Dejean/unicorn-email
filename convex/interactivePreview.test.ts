import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import {
	interactivePreviewPathPrefix,
	previewLinkWindowMs,
	signContentLink,
	verifyContentLink
} from './lib/contentLinks';
import { previewClaims } from './lib/interactiveLinks';
import schema from './schema';
import { modules } from './test.setup';

// The studio's interactive preview of a draft (ADR-004, issue 77): `templates.preparePreview`
// keeps one prepared row per template, `templates.interactivePreviewLink` signs a short link to
// it for members, and the `/interactive/preview/` route serves it to the frames server.

vi.mock('../lib/interactive/registry', async () => ({
	registry: (await import('../lib/interactive/registry.fixture')).fixtureRegistry
}));

const secret = 'test-content-signing-secret';
const framesOrigin = 'https://unicorn-email-frames.vercel.app';
const now = Date.UTC(2026, 10, 30, 12, 2);
const window = Math.floor(now / previewLinkWindowMs);
const manifest = [{ name: 'sample', version: '1.0.0', props: { label: 'Sale ends' } }];
const draft = {
	html: '<h1 onclick="x()">Winter</h1><unicorn-slot></unicorn-slot>',
	css: 'h1{margin:0}',
	manifest
};

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(now);
	vi.stubEnv('CONTENT_SIGNING_SECRET', secret);
	vi.stubEnv('FRAMES_ORIGIN', framesOrigin);
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllEnvs();
});

async function seed({ flag = true } = {}) {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const designer = await user('designer');
		const outsider = await user('outsider');
		const publisher = (slug: string, createdBy: Id<'users'>) =>
			ctx.db.insert('publishers', {
				name: slug,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Test publisher.',
				createdBy
			});
		const alderOak = await publisher('alder-oak', designer);
		const birchLane = await publisher('birch-lane', outsider);
		await ctx.db.insert('publisherMemberships', {
			publisherId: alderOak,
			userId: designer,
			role: 'designer'
		});
		await ctx.db.insert('publisherMemberships', {
			publisherId: birchLane,
			userId: outsider,
			role: 'owner'
		});
		const templateId = await ctx.db.insert('templates', {
			publisherId: alderOak,
			name: 'Winter',
			html: draft.html,
			css: draft.css,
			version: 1,
			createdBy: designer,
			updatedBy: designer,
			updatedAt: now
		});
		if (flag) await ctx.db.insert('featureFlags', { name: 'interactivePromotions', enabled: true });
		return { templateId };
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	return { t, as, designer: as('designer'), ...ids };
}

async function errorCode(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string }>).data.code;
}

/** The route's path for a preview link, as the frames server asks for it. */
function routePath(url: string) {
	const link = new URL(url);
	return `${interactivePreviewPathPrefix}${link.pathname.slice('/preview/'.length)}${link.search}`;
}

describe('preparing a preview', () => {
	test('stores what prepareInteractive returns, sanitized, and overwrites the one row', async () => {
		const { t, designer, templateId } = await seed();
		const first = await designer.mutation(api.templates.preparePreview, { templateId, ...draft });
		expect(first).toMatchObject({ ok: true, version: expect.stringMatching(/^[0-9a-f]{64}$/) });
		const second = await designer.mutation(api.templates.preparePreview, {
			templateId,
			...draft,
			html: '<h2>Spring</h2><unicorn-slot></unicorn-slot>'
		});
		const rows = await t.run((ctx) => ctx.db.query('interactivePreviews').collect());
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({
			templateId,
			html: '<h2>Spring</h2><unicorn-slot></unicorn-slot>',
			manifest,
			version: second.ok ? second.version : ''
		});
		expect(second.ok && first.ok && second.version !== first.version).toBe(true);
	});

	test('sanitizes the designer’s HTML, as publishing would', async () => {
		const { t, designer, templateId } = await seed();
		await designer.mutation(api.templates.preparePreview, { templateId, ...draft });
		const [row] = await t.run((ctx) => ctx.db.query('interactivePreviews').collect());
		expect(row.html).toBe('<h1>Winter</h1><unicorn-slot></unicorn-slot>');
	});

	test('an unchanged draft writes nothing', async () => {
		const { t, designer, templateId } = await seed();
		await designer.mutation(api.templates.preparePreview, { templateId, ...draft });
		const [before] = await t.run((ctx) => ctx.db.query('interactivePreviews').collect());
		vi.setSystemTime(now + 60_000);
		await designer.mutation(api.templates.preparePreview, { templateId, ...draft });
		const [after] = await t.run((ctx) => ctx.db.query('interactivePreviews').collect());
		expect(after.updatedAt).toBe(before.updatedAt);
	});

	test('a draft that doesn’t pass gets its problems and leaves the row as it was', async () => {
		const { t, designer, templateId } = await seed();
		await designer.mutation(api.templates.preparePreview, { templateId, ...draft });
		const result = await designer.mutation(api.templates.preparePreview, {
			templateId,
			...draft,
			html: '<h1>No slot</h1>'
		});
		expect(result.ok).toBe(false);
		expect(!result.ok && result.problems.length).toBeGreaterThan(0);
		const [row] = await t.run((ctx) => ctx.db.query('interactivePreviews').collect());
		expect(row.html).toBe('<h1>Winter</h1><unicorn-slot></unicorn-slot>');
	});

	test('is refused while the flag is off', async () => {
		const { designer, templateId } = await seed({ flag: false });
		expect(
			await errorCode(designer.mutation(api.templates.preparePreview, { templateId, ...draft }))
		).toBe('NOT_AVAILABLE');
	});

	test('is refused to anyone not a member of the template’s publisher', async () => {
		const { as, templateId } = await seed();
		expect(
			await errorCode(
				as('outsider').mutation(api.templates.preparePreview, { templateId, ...draft })
			)
		).toBe('FORBIDDEN');
	});

	test('never writes an artifact, so publishing can’t pick a preview up', async () => {
		const { t, designer, templateId } = await seed();
		await designer.mutation(api.templates.preparePreview, { templateId, ...draft });
		expect(await t.run((ctx) => ctx.db.query('renderArtifacts').collect())).toEqual([]);
	});
});

describe('the preview link', () => {
	test('is signed for the preview purpose, names the version, and lasts five to ten minutes', async () => {
		const { designer, templateId } = await seed();
		const prepared = await designer.mutation(api.templates.preparePreview, {
			templateId,
			...draft
		});
		const link = await designer.query(api.templates.interactivePreviewLink, { templateId, window });
		if (!('url' in link) || !prepared.ok) throw new Error('expected a link');
		const url = new URL(link.url);
		expect(url.origin).toBe(framesOrigin);
		expect(url.pathname).toBe(`/preview/${templateId}`);
		expect(url.searchParams.get('v')).toBe(prepared.version);
		expect(link.expires).toBe((window + 2) * previewLinkWindowMs);
		expect(link.expires - now).toBeGreaterThan(5 * 60_000);
		expect(link.expires - now).toBeLessThanOrEqual(10 * 60_000);
		const claims = previewClaims({ templateId, version: prepared.version, expires: link.expires });
		const signature = url.searchParams.get('s') ?? '';
		expect(await verifyContentLink(secret, claims, signature, now, 'interactive-preview')).toBe(
			true
		);
		expect(await verifyContentLink(secret, claims, signature, now, 'interactive')).toBe(false);
		expect(await verifyContentLink(secret, claims, signature, now, 'content')).toBe(false);
	});

	test('says why there is none', async () => {
		const off = await seed({ flag: false });
		expect(
			await off.designer.query(api.templates.interactivePreviewLink, {
				templateId: off.templateId,
				window
			})
		).toEqual({ reason: 'off' });

		const { t, designer, templateId } = await seed();
		const ask = (w = window) =>
			designer.query(api.templates.interactivePreviewLink, { templateId, window: w });
		expect(await ask()).toEqual({ reason: 'none' });
		expect(await ask(window - 5)).toEqual({ reason: 'clock' });
		await designer.mutation(api.templates.preparePreview, { templateId, ...draft });
		await t.run(async (ctx) => {
			const [row] = await ctx.db.query('interactivePreviews').collect();
			await ctx.db.patch(row._id, {
				manifest: [{ name: 'sample', version: '0.9.0', props: { label: 'Ends' } }]
			});
		});
		expect(await ask()).toEqual({ reason: 'withdrawn', component: 'sample@0.9.0' });
		vi.stubEnv('FRAMES_ORIGIN', '');
		expect(await ask()).toEqual({ reason: 'not-set-up' });
	});

	test('is refused to anyone not a member', async () => {
		const { as, templateId } = await seed();
		expect(
			await errorCode(
				as('outsider').query(api.templates.interactivePreviewLink, { templateId, window })
			)
		).toBe('FORBIDDEN');
	});
});

describe('the preview route', () => {
	async function prepared() {
		const fixture = await seed();
		await fixture.designer.mutation(api.templates.preparePreview, {
			templateId: fixture.templateId,
			...draft
		});
		const link = await fixture.designer.query(api.templates.interactivePreviewLink, {
			templateId: fixture.templateId,
			window
		});
		if (!('url' in link)) throw new Error('expected a link');
		return { ...fixture, path: routePath(link.url), link };
	}

	test('serves the prepared preview as JSON, never cached', async () => {
		const { t, path } = await prepared();
		const response = await t.fetch(path);
		expect(response.status).toBe(200);
		expect(response.headers.get('Cache-Control')).toBe('no-store');
		expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
		expect(await response.json()).toEqual({
			html: '<h1>Winter</h1><unicorn-slot></unicorn-slot>',
			css: expect.stringContaining('margin'),
			manifest
		});
	});

	test('a link to an older version stops working once the draft changes', async () => {
		const { t, designer, templateId, path } = await prepared();
		await designer.mutation(api.templates.preparePreview, {
			templateId,
			...draft,
			html: '<h2>Spring</h2><unicorn-slot></unicorn-slot>'
		});
		expect((await t.fetch(path)).status).toBe(404);
	});

	test('with the flag off, or no frames origin, nothing is served', async () => {
		const { t, path } = await prepared();
		vi.stubEnv('FRAMES_ORIGIN', '');
		expect((await t.fetch(path)).status).toBe(404);
		vi.stubEnv('FRAMES_ORIGIN', framesOrigin);
		await t.run(async (ctx) => {
			const [flag] = await ctx.db.query('featureFlags').collect();
			await ctx.db.patch(flag._id, { enabled: false });
		});
		expect((await t.fetch(path)).status).toBe(404);
	});

	test('a tampered, expired or wrongly purposed link is refused', async () => {
		const { t, templateId, path, link } = await prepared();
		expect((await t.fetch(path.replace(/s=[0-9a-f]{64}/, `s=${'0'.repeat(64)}`))).status).toBe(403);
		const version = new URL(link.url).searchParams.get('v') ?? '';
		const forged = async (purpose: 'interactive' | 'content', expires = link.expires) => {
			const s = await signContentLink(
				secret,
				previewClaims({ templateId, version, expires }),
				purpose
			);
			return `${interactivePreviewPathPrefix}${templateId}?${new URLSearchParams({
				v: version,
				e: String(expires),
				s
			})}`;
		};
		expect((await t.fetch(await forged('interactive'))).status).toBe(403);
		expect((await t.fetch(await forged('content'))).status).toBe(403);
		vi.setSystemTime(link.expires + 1);
		expect((await t.fetch(path)).status).toBe(403);
	});

	test('a preview link isn’t accepted as a reader’s link', async () => {
		const { t, templateId, link } = await prepared();
		const url = new URL(link.url);
		const asReader = `/interactive/${templateId}?${new URLSearchParams({
			p: templateId,
			e: url.searchParams.get('e') ?? '',
			s: url.searchParams.get('s') ?? ''
		})}`;
		expect((await t.fetch(asReader)).status).toBe(403);
	});

	test('a component withdrawn since answers 410', async () => {
		const { t, path } = await prepared();
		await t.run(async (ctx) => {
			const [row] = await ctx.db.query('interactivePreviews').collect();
			await ctx.db.patch(row._id, {
				manifest: [{ name: 'sample', version: '0.9.0', props: { label: 'Ends' } }]
			});
		});
		expect((await t.fetch(path)).status).toBe(410);
	});
});
