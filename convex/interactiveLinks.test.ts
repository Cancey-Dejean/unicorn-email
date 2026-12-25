import { convexTest } from 'convex-test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api } from './_generated/api';
import { deliver } from './deliveries';
import { contentLinkWindowMs, verifyContentLink } from './lib/contentLinks';
import { framePathPrefix, framesOrigin } from './lib/interactiveLinks';
import { publishRevision, storeArtifact, storeInteractiveArtifact } from './promotions';
import schema from './schema';
import { recordConsent } from './subscriptions';
import { modules } from './test.setup';

// Links to interactive promotions on the third origin, and the kill switch (ADR-004, issue 76):
// issued after the same checks as content-origin links, signed for the interactive purpose, and
// never for a promotion with the flag off, a withdrawn component or no interactive version. The
// reader then gets the static version.

vi.mock('../lib/interactive/registry', async () => ({
	registry: (await import('../lib/interactive/registry.fixture')).fixtureRegistry
}));

const secret = 'test-content-signing-secret';
const frames = 'https://frames.test';
const now = Date.UTC(2026, 10, 29, 12, 30);
const window = Math.floor(now / contentLinkWindowMs);

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(now);
	vi.stubEnv('CONTENT_SIGNING_SECRET', secret);
	vi.stubEnv('FRAMES_ORIGIN', frames);
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllEnvs();
});

/** A public promotion with an interactive version, sent to `subscriber` but not `other`. */
async function seed({ flag = true, interactive = true } = {}) {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const designer = await user('designer');
		const subscriber = await user('subscriber');
		await user('other');
		const admin = await user('admin');
		await ctx.db.insert('platformRoles', { userId: admin, role: 'superadmin' });
		const publisherId = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Test publisher.',
			createdBy: designer
		});
		await ctx.db.insert('publisherMemberships', { publisherId, userId: designer, role: 'owner' });
		await recordConsent(ctx, { subscriberId: subscriber, publisherId, source: 'seed' });
		const promotionId = await ctx.db.insert('promotions', {
			publisherId,
			title: 'Oak table',
			createdBy: designer,
			status: 'active',
			visibility: 'public'
		});
		const artifactId = await storeArtifact(ctx, { publisherId, html: '<h1>Oak</h1>', css: '' });
		const interactiveArtifactId = interactive
			? await storeInteractiveArtifact(ctx, {
					publisherId,
					html: '<h1>Oak</h1><unicorn-slot></unicorn-slot>',
					css: '',
					manifest: [{ name: 'sample', version: '1.0.0', props: { label: 'Ends' } }]
				})
			: undefined;
		const revisionId = await publishRevision(ctx, {
			promotionId,
			artifactId,
			interactiveArtifactId,
			title: 'Oak table',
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
			audience: 1,
			delivered: 1,
			startedAt: 0
		});
		const deliveryId = (await deliver(ctx, { campaignId, subscriberId: subscriber }))!;
		if (flag) await ctx.db.insert('featureFlags', { name: 'interactivePromotions', enabled: true });
		return { promotionId, interactiveArtifactId, deliveryId };
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	/** The link each of the four queries gives, as the reader, the public, the admin and the studio. */
	const links = async () => ({
		inbox: await as('subscriber').query(api.inbox.interactiveLink, {
			deliveryId: ids.deliveryId,
			window
		}),
		brand: await t.query(api.brands.interactiveLink, {
			slug: 'alder-oak',
			promotionId: ids.promotionId,
			window
		}),
		admin: await as('admin').query(api.admin.interactiveLink, {
			promotionId: ids.promotionId,
			window
		}),
		studio: await as('designer').query(api.studio.interactiveLink, {
			promotionId: ids.promotionId,
			window
		})
	});
	return { t, as, links, ...ids };
}

describe('interactive links', () => {
	test('each reader gets a link to the frames server, signed for the interactive purpose only', async () => {
		const { links, promotionId, interactiveArtifactId } = await seed();
		for (const link of Object.values(await links())) {
			expect(link).not.toBeNull();
			const url = new URL(link!.url);
			expect(url.origin).toBe(frames);
			expect(url.pathname).toBe(`${framePathPrefix}${interactiveArtifactId}`);
			const claims = {
				promotionId,
				artifactId: interactiveArtifactId!,
				expires: Number(url.searchParams.get('e'))
			};
			expect(url.searchParams.get('p')).toBe(promotionId);
			expect(claims.expires).toBe(link!.expires);
			const signature = url.searchParams.get('s')!;
			expect(await verifyContentLink(secret, claims, signature, now, 'interactive')).toBe(true);
			expect(await verifyContentLink(secret, claims, signature, now, 'content')).toBe(false);
		}
	});

	test('someone who may not read it gets no link', async () => {
		const { as, t, deliveryId, promotionId } = await seed();
		expect(await as('other').query(api.inbox.interactiveLink, { deliveryId, window })).toBeNull();
		await expect(
			as('other').query(api.admin.interactiveLink, { promotionId, window })
		).rejects.toThrow();
		await expect(
			as('other').query(api.studio.interactiveLink, { promotionId, window })
		).rejects.toThrow();
		await t.run((ctx) => ctx.db.patch(promotionId, { visibility: 'subscribers' }));
		expect(
			await t.query(api.brands.interactiveLink, { slug: 'alder-oak', promotionId, window })
		).toBeNull();
	});

	test('a window that isn’t current gets no link', async () => {
		const { as, deliveryId } = await seed();
		expect(
			await as('subscriber').query(api.inbox.interactiveLink, { deliveryId, window: window + 2 })
		).toBeNull();
	});

	test('a promotion with no interactive version gets no link', async () => {
		const { links } = await seed({ interactive: false });
		expect(await links()).toEqual({ inbox: null, brand: null, admin: null, studio: null });
	});

	test('the flag off stops every link at once', async () => {
		const { links } = await seed({ flag: false });
		expect(await links()).toEqual({ inbox: null, brand: null, admin: null, studio: null });
	});

	test('a component withdrawn since it was published stops the links for it', async () => {
		const { links, t, interactiveArtifactId } = await seed();
		// sample@0.9.0 is withdrawn in the fixture registry, as a version would be after it went out.
		await t.run((ctx) =>
			ctx.db.patch(interactiveArtifactId!, {
				manifest: [{ name: 'sample', version: '0.9.0', props: { label: 'Ends' } }]
			})
		);
		expect(await links()).toEqual({ inbox: null, brand: null, admin: null, studio: null });
	});

	test('a component no longer in the registry stops the links for it', async () => {
		const { links, t, interactiveArtifactId } = await seed();
		await t.run((ctx) =>
			ctx.db.patch(interactiveArtifactId!, {
				manifest: [{ name: 'carousel', version: '1.0.0', props: {} }]
			})
		);
		expect(await links()).toEqual({ inbox: null, brand: null, admin: null, studio: null });
	});

	test('a promotion taken down gets no link', async () => {
		const { links, t, promotionId } = await seed();
		await t.run((ctx) => ctx.db.patch(promotionId, { status: 'removed' }));
		expect(await links()).toEqual({ inbox: null, brand: null, admin: null, studio: null });
	});

	test('without a signing secret or frames origin, there are no links', async () => {
		const { links } = await seed();
		vi.stubEnv('FRAMES_ORIGIN', '');
		expect(await links()).toEqual({ inbox: null, brand: null, admin: null, studio: null });
		vi.stubEnv('FRAMES_ORIGIN', frames);
		vi.stubEnv('CONTENT_SIGNING_SECRET', '');
		expect(await links()).toEqual({ inbox: null, brand: null, admin: null, studio: null });
	});
});

describe('framesOrigin', () => {
	test('only a bare https: origin', () => {
		expect(framesOrigin('https://unicorn-email-frames.vercel.app')).toBe(
			'https://unicorn-email-frames.vercel.app'
		);
		expect(framesOrigin('https://frames.test/')).toBe('https://frames.test');
		for (const odd of [
			'',
			'http://frames.test',
			'http://frames.test:41874',
			'http://localhost.frames.test:41874',
			'http://localhost',
			'http://localhost:41874/p',
			'https://frames.test/p',
			'https://u:p@frames.test',
			'frames.test',
			'javascript:alert(1)'
		]) {
			expect(framesOrigin(odd)).toBeNull();
		}
	});

	test('or localhost with a port, for development', () => {
		expect(framesOrigin('http://localhost:41874')).toBe('http://localhost:41874');
	});
});
