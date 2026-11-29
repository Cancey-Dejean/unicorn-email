import { convexTest } from 'convex-test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { contentLinkWindowMs, interactivePathPrefix, signContentLink } from './lib/contentLinks';
import { publishRevision, storeArtifact, storeInteractiveArtifact } from './promotions';
import schema from './schema';
import { modules } from './test.setup';

// The interactive content route (ADR-004, issue 75): a promotion's sanitized content as JSON,
// for the frames server on the third origin, on a link signed for the interactive purpose.

vi.mock('../lib/interactive/registry', async () => ({
	registry: (await import('../lib/interactive/registry.fixture')).fixtureRegistry
}));

const manifest = [{ name: 'countdown', version: '1.0.0', props: { label: 'Sale ends' } }];

const secret = 'test-content-signing-secret';
const now = Date.UTC(2026, 10, 29, 12, 30);

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(now);
	vi.stubEnv('CONTENT_SIGNING_SECRET', secret);
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllEnvs();
});

async function seed({ flag = true } = {}) {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const designer = await ctx.db.insert('users', {
			tokenIdentifier: 'clerk|designer',
			clerkId: 'designer'
		});
		const publisherId = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Test publisher.',
			createdBy: designer
		});
		const promotionId = await ctx.db.insert('promotions', {
			publisherId,
			title: 'Oak table',
			createdBy: designer,
			status: 'active'
		});
		const staticArtifactId = await storeArtifact(ctx, {
			publisherId,
			html: '<h1>Oak table</h1>',
			css: 'h1{margin:0}'
		});
		const artifactId = await storeInteractiveArtifact(ctx, {
			publisherId,
			html: '<h1 onclick="x()">Oak table</h1><unicorn-slot></unicorn-slot>',
			css: 'h1{margin:0}',
			manifest
		});
		await publishRevision(ctx, {
			promotionId,
			artifactId: staticArtifactId,
			interactiveArtifactId: artifactId,
			title: 'Oak table',
			preheader: '',
			publishedBy: designer
		});
		if (flag) await ctx.db.insert('featureFlags', { name: 'interactivePromotions', enabled: true });
		return { promotionId, artifactId, staticArtifactId };
	});
	return { t, ...ids };
}

async function link(
	claims: { promotionId: string; artifactId: string; expires?: number },
	purpose: 'content' | 'interactive' = 'interactive'
) {
	const full = { ...claims, expires: claims.expires ?? now + contentLinkWindowMs };
	const query = new URLSearchParams({
		p: full.promotionId,
		e: String(full.expires),
		s: await signContentLink(secret, full, purpose)
	});
	return `${interactivePathPrefix}${full.artifactId}?${query}`;
}

describe('interactive content route', () => {
	test('a valid link gets the stored, sanitized content as JSON, kept only until it expires', async () => {
		const { t, promotionId, artifactId } = await seed();
		const response = await t.fetch(await link({ promotionId, artifactId }));
		expect(response.status).toBe(200);
		expect(response.headers.get('Content-Type')).toMatch(/^application\/json/);
		expect(response.headers.get('Cache-Control')).toBe(
			`private, max-age=${contentLinkWindowMs / 1000}`
		);
		expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
		const body = await response.json();
		expect(body).toEqual({
			html: '<h1>Oak table</h1><unicorn-slot></unicorn-slot>',
			css: expect.stringContaining('margin'),
			manifest
		});
	});

	test('a static artifact is not served here, even on a valid link', async () => {
		const { t, promotionId, staticArtifactId } = await seed();
		const response = await t.fetch(await link({ promotionId, artifactId: staticArtifactId }));
		expect(response.status).toBe(404);
	});

	test('with the flag off, nothing is served', async () => {
		const { t, promotionId, artifactId } = await seed({ flag: false });
		expect((await t.fetch(await link({ promotionId, artifactId }))).status).toBe(404);
	});

	test('a content-origin link is refused here', async () => {
		const { t, promotionId, artifactId } = await seed();
		expect((await t.fetch(await link({ promotionId, artifactId }, 'content'))).status).toBe(403);
	});

	test('a tampered, unsigned or expired link is refused', async () => {
		const { t, promotionId, artifactId } = await seed();
		const url = await link({ promotionId, artifactId });
		expect((await t.fetch(url.replace(/s=[0-9a-f]/, 's=0'))).status).toBe(403);
		expect((await t.fetch(url.replace(/&s=.*$/, ''))).status).toBe(403);
		expect((await t.fetch(await link({ promotionId, artifactId, expires: now - 1 }))).status).toBe(
			403
		);
	});

	test('a promotion taken down answers 410, on a link handed out before', async () => {
		const { t, promotionId, artifactId } = await seed();
		const url = await link({ promotionId, artifactId });
		await t.run((ctx) => ctx.db.patch(promotionId, { status: 'removed' }));
		expect((await t.fetch(url)).status).toBe(410);
	});

	test('a component withdrawn since answers 410, on a link handed out before', async () => {
		const { t, promotionId, artifactId } = await seed();
		const url = await link({ promotionId, artifactId });
		// countdown@0.9.0 is withdrawn in the fixture registry.
		await t.run((ctx) =>
			ctx.db.patch(artifactId, {
				manifest: [{ name: 'countdown', version: '0.9.0', props: { label: 'Ends' } }]
			})
		);
		const response = await t.fetch(url);
		expect(response.status).toBe(410);
		expect(response.headers.get('Cache-Control')).toBe('no-store');
	});

	test('another publisher’s artifact under this promotion is not found', async () => {
		const { t, promotionId } = await seed();
		const otherArtifact = await t.run(async (ctx) => {
			const owner = await ctx.db.insert('users', { tokenIdentifier: 'clerk|o', clerkId: 'o' });
			const publisherId = await ctx.db.insert('publishers', {
				name: 'Lumen',
				slug: 'lumen',
				status: 'approved',
				category: 'Sport',
				description: 'Other publisher.',
				createdBy: owner
			});
			return storeArtifact(ctx, { publisherId, html: '<p>Other</p>', css: '' });
		});
		const response = await t.fetch(await link({ promotionId, artifactId: otherArtifact }));
		expect(response.status).toBe(404);
	});
});
