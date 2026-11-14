import { convexTest } from 'convex-test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import {
	contentLinkWindowMs,
	linkExpiry,
	signContentLink,
	verifyContentLink
} from './lib/contentLinks';
import { contentResponseHeaders, frameAncestorsDirective } from './lib/contentOrigin';
import { deliver } from './deliveries';
import { publishRevision, storeArtifact } from './promotions';
import schema from './schema';
import { recordConsent } from './subscriptions';
import { modules } from './test.setup';

// The content origin (issue 61, ADR-002): signed links to a promotion's document on the Convex
// site, issued only to someone allowed to read it, and served with headers that keep it framed by
// the app alone.

const secret = 'test-content-signing-secret';
const site = 'https://test-site.convex.site';
const app = 'https://unicornemail.com';
// 12:30 on some day, so the current window is 12:00 to 13:00.
const now = Date.UTC(2026, 10, 14, 12, 30);
const window = Math.floor(now / contentLinkWindowMs);

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(now);
	vi.stubEnv('CONTENT_SIGNING_SECRET', secret);
	vi.stubEnv('CONVEX_SITE_URL', site);
	vi.stubEnv('CONTENT_FRAME_ANCESTORS', `${app} http://localhost:3000`);
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllEnvs();
});

/** A publisher with one sent promotion, delivered to `subscriber` but not `other`. */
async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const designer = await user('designer');
		const subscriber = await user('subscriber');
		await user('other');
		const publisherId = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Test publisher.',
			createdBy: designer
		});
		await recordConsent(ctx, { subscriberId: subscriber, publisherId, source: 'seed' });
		const promotionId = await ctx.db.insert('promotions', {
			publisherId,
			title: 'Oak table',
			createdBy: designer,
			status: 'active'
		});
		const artifactId = await storeArtifact(ctx, {
			publisherId,
			html: '<h1>Oak table</h1>',
			css: 'h1{margin:0}'
		});
		const revisionId = await publishRevision(ctx, {
			promotionId,
			artifactId,
			title: 'Oak table',
			preheader: 'About the table',
			publishedBy: designer
		});
		const campaignId = await ctx.db.insert('campaigns', {
			publisherId,
			promotionId,
			revisionId,
			createdBy: designer,
			status: 'published',
			idempotencyKey: crypto.randomUUID(),
			audience: 1,
			delivered: 1,
			startedAt: 0
		});
		const deliveryId = (await deliver(ctx, { campaignId, subscriberId: subscriber }))!;
		const admin = await user('admin');
		await ctx.db.insert('platformRoles', { userId: admin, role: 'superadmin' });
		await ctx.db.insert('featureFlags', { name: 'contentOrigin', enabled: true });
		return { promotionId, artifactId, deliveryId };
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	return { t, as, ...ids };
}

const path = (url: string) => url.slice(site.length);

describe('signed content links', () => {
	const claims = { promotionId: 'p1', artifactId: 'a1', expires: now + contentLinkWindowMs };

	test('a link verifies only for exactly what it was signed for, until it expires', async () => {
		const signature = await signContentLink(secret, claims);
		expect(await verifyContentLink(secret, claims, signature, now)).toBe(true);
		for (const changed of [
			{ ...claims, promotionId: 'p2' },
			{ ...claims, artifactId: 'a2' },
			{ ...claims, expires: claims.expires + 1 }
		]) {
			expect(await verifyContentLink(secret, changed, signature, now)).toBe(false);
		}
		expect(await verifyContentLink('another-secret', claims, signature, now)).toBe(false);
		expect(await verifyContentLink(secret, claims, 'abc', now)).toBe(false);
		expect(await verifyContentLink(secret, claims, signature, claims.expires)).toBe(false);
	});

	test('a link dated further ahead than any issued is refused, even correctly signed', async () => {
		const farAhead = { ...claims, expires: now + 3 * contentLinkWindowMs };
		expect(
			await verifyContentLink(secret, farAhead, await signContentLink(secret, farAhead), now)
		).toBe(false);
	});

	test('links last to the end of the next hour, for the current hour give or take one', () => {
		expect(linkExpiry(window, now)).toBe((window + 2) * contentLinkWindowMs);
		expect(linkExpiry(window - 1, now)).toBe((window + 1) * contentLinkWindowMs);
		expect(linkExpiry(window + 2, now)).toBeNull();
		expect(linkExpiry(window - 2, now)).toBeNull();
		expect(linkExpiry(window + 0.5, now)).toBeNull();
	});
});

describe('who gets a link', () => {
	test('the recipient gets a link to the delivery’s artifact; nobody else does', async () => {
		const { t, as, deliveryId, artifactId, promotionId } = await seed();
		const link = await as('subscriber').query(api.inbox.contentLink, { deliveryId, window });
		expect(link?.url).toMatch(
			new RegExp(`^${site}/content/${artifactId}\\?p=${promotionId}&e=\\d+&s=[0-9a-f]{64}$`)
		);
		expect(link?.expires).toBe((window + 2) * contentLinkWindowMs);
		expect(await as('other').query(api.inbox.contentLink, { deliveryId, window })).toBeNull();
		await expect(t.query(api.inbox.contentLink, { deliveryId, window })).rejects.toThrow();
		// A window from the reader's clock that's hours out gets nothing.
		expect(
			await as('subscriber').query(api.inbox.contentLink, { deliveryId, window: window + 5 })
		).toBeNull();
	});

	test('no link once the promotion is taken down', async () => {
		const { t, as, deliveryId, promotionId } = await seed();
		await t.run((ctx) => ctx.db.patch(promotionId, { status: 'removed' }));
		expect(await as('subscriber').query(api.inbox.contentLink, { deliveryId, window })).toBeNull();
	});

	test('no link without a signing secret, so the reader renders in place', async () => {
		const { as, deliveryId } = await seed();
		vi.stubEnv('CONTENT_SIGNING_SECRET', '');
		expect(await as('subscriber').query(api.inbox.contentLink, { deliveryId, window })).toBeNull();
	});

	test('turning the flag off stops every link at once, so readers render in place', async () => {
		const { t, as, deliveryId, promotionId } = await seed();
		await t.run((ctx) => ctx.db.patch(promotionId, { visibility: 'public' }));
		const links = () =>
			Promise.all([
				as('subscriber').query(api.inbox.contentLink, { deliveryId, window }),
				t.query(api.brands.contentLink, { slug: 'alder-oak', promotionId, window }),
				as('admin').query(api.admin.contentLink, { promotionId, window })
			]);
		expect((await links()).every((link) => link !== null)).toBe(true);
		await t.mutation(internal.featureFlags.set, { name: 'contentOrigin', enabled: false });
		expect(await links()).toEqual([null, null, null]);
		await t.mutation(internal.featureFlags.set, { name: 'contentOrigin', enabled: true });
		expect((await links()).every((link) => link !== null)).toBe(true);
	});

	test('a flag with no row is off', async () => {
		const { t, as, deliveryId } = await seed();
		await t.run(async (ctx) => {
			for (const flag of await ctx.db.query('featureFlags').collect())
				await ctx.db.delete(flag._id);
		});
		expect(await as('subscriber').query(api.inbox.contentLink, { deliveryId, window })).toBeNull();
	});

	test('only a super admin gets an admin link, and none for a promotion taken down', async () => {
		const { t, as, promotionId } = await seed();
		expect(
			(await as('admin').query(api.admin.contentLink, { promotionId, window }))?.url
		).toContain('/content/');
		await expect(
			as('subscriber').query(api.admin.contentLink, { promotionId, window })
		).rejects.toThrow();
		await t.run((ctx) => ctx.db.patch(promotionId, { status: 'removed' }));
		expect(await as('admin').query(api.admin.contentLink, { promotionId, window })).toBeNull();
	});

	test('anyone gets a link to a public email, and nobody to a private one', async () => {
		const { t, promotionId } = await seed();
		const args = { slug: 'alder-oak', promotionId, window };
		expect(await t.query(api.brands.contentLink, args)).toBeNull();
		await t.run((ctx) => ctx.db.patch(promotionId, { visibility: 'public' }));
		expect((await t.query(api.brands.contentLink, args))?.url).toContain('/content/');
		expect(await t.query(api.brands.contentLink, { ...args, slug: 'northwind' })).toBeNull();
	});
});

describe('the content origin', () => {
	async function served() {
		const seeded = await seed();
		const link = await seeded
			.as('subscriber')
			.query(api.inbox.contentLink, { deliveryId: seeded.deliveryId, window });
		return { ...seeded, url: path(link!.url) };
	}

	test('serves the promotion’s document with the CSP, framing and caching headers', async () => {
		const { t, url } = await served();
		const response = await t.fetch(url);
		expect(response.status).toBe(200);
		const body = await response.text();
		expect(body).toContain('<h1>Oak table</h1>');
		expect(body).toContain('<base target="_blank">');
		const csp = response.headers.get('Content-Security-Policy');
		expect(csp).toBe(
			`default-src 'none'; style-src 'unsafe-inline'; img-src ${site}/assets/ data:; font-src data:; form-action 'none'; frame-ancestors ${app} http://localhost:3000; sandbox allow-popups allow-popups-to-escape-sandbox`
		);
		expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
		expect(response.headers.get('Cache-Control')).toBe(
			`private, max-age=${((window + 2) * contentLinkWindowMs - now) / 1000}`
		);
		expect(response.headers.get('Referrer-Policy')).toBe('no-referrer');
		expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
		expect(response.headers.get('Set-Cookie')).toBeNull();
	});

	test('refuses a tampered, expired or unsigned link', async () => {
		const { t, url, deliveryId } = await served();
		const tampered = url.replace(/s=([0-9a-f])/, (_, c: string) => `s=${c === '0' ? '1' : '0'}`);
		expect((await t.fetch(tampered)).status).toBe(403);
		expect((await t.fetch(url.replace(/&s=.*$/, ''))).status).toBe(403);
		expect((await t.fetch(url.replace(/\/content\/[^?]+/, `/content/${deliveryId}`))).status).toBe(
			403
		);
		vi.setSystemTime((window + 2) * contentLinkWindowMs);
		expect((await t.fetch(url)).status).toBe(403);
	});

	test('a promotion taken down stops being served, even on a link already handed out', async () => {
		const { t, url, promotionId } = await served();
		await t.run((ctx) => ctx.db.patch(promotionId, { status: 'removed' }));
		const response = await t.fetch(url);
		expect(response.status).toBe(410);
		expect(await response.text()).not.toContain('Oak table');
	});

	test('serves nothing until the deployment is set up', async () => {
		const { t, url } = await served();
		vi.stubEnv('CONTENT_FRAME_ANCESTORS', '');
		expect((await t.fetch(url)).status).toBe(500);
	});

	test('only well-formed origins may frame it', () => {
		expect(frameAncestorsDirective(`${app}, http://localhost:5180 *`)).toBe(
			`frame-ancestors ${app} http://localhost:5180`
		);
		expect(frameAncestorsDirective(`${app}/inbox javascript:alert(1) https://*.example.com`)).toBe(
			"frame-ancestors 'none'"
		);
		expect(
			contentResponseHeaders({ assetOrigin: site, frameAncestors: '', expires: now, now })[
				'Cache-Control'
			]
		).toBe('private, max-age=0');
	});
});
