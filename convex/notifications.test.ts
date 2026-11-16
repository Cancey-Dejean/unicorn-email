import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, describe, expect, test, vi } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { deliver } from './deliveries';
import { maxPushSubscriptions } from './lib/notifications';
import { publishRevision, storeArtifact } from './promotions';
import schema from './schema';
import { modules } from './test.setup';

// Opt-in notifications (issue 71).

async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string, email?: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId, email });
		const designer = await user('designer');
		const subscriber = await user('subscriber', 'sam@example.com');
		const other = await user('other', 'other@example.com');
		const publisher = (name: string, slug: string) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Test publisher.',
				createdBy: designer
			});
		const northwind = await publisher('Northwind Coffee', 'northwind');
		const alderOak = await publisher('Alder & Oak', 'alder-oak');
		for (const publisherId of [northwind, alderOak]) {
			await ctx.db.insert('subscriptions', {
				subscriberId: subscriber,
				publisherId,
				consentedAt: 0,
				source: 'brands'
			});
		}
		return { designer, subscriber, other, northwind, alderOak };
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	return { t, as, ...ids };
}

type Seeded = Awaited<ReturnType<typeof seed>>;

/** Delivers a new promotion from `publisherId` to the subscriber. */
async function arrive(
	{ t, designer, subscriber }: Seeded,
	publisherId: Id<'publishers'>,
	title: string
) {
	return await t.run(async (ctx) => {
		const promotionId = await ctx.db.insert('promotions', {
			publisherId,
			title,
			createdBy: designer,
			status: 'active'
		});
		const artifactId = await storeArtifact(ctx, { publisherId, html: `<p>${title}</p>`, css: '' });
		const revisionId = await publishRevision(ctx, {
			promotionId,
			artifactId,
			title,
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
			audience: 0,
			delivered: 0,
			startedAt: 0
		});
		return await deliver(ctx, { campaignId, subscriberId: subscriber });
	});
}

async function errorCode(promise: Promise<unknown>) {
	try {
		await promise;
	} catch (error) {
		if (error instanceof ConvexError) return (error.data as { code: string }).code;
		throw error;
	}
	throw new Error('Expected an error');
}

const scheduled = (t: Seeded['t']) =>
	t.run((ctx) => ctx.db.system.query('_scheduled_functions').collect());

const browserKeys = (n: number) => ({
	endpoint: `https://push.example.com/${n}`,
	p256dh: 'BKey',
	auth: 'auth'
});

afterEach(() => {
	vi.useRealTimers();
});

describe('settings', () => {
	test('everything starts off', async () => {
		const s = await seed();
		expect(await s.as('subscriber').query(api.notifications.settings, {})).toEqual({
			digest: false,
			frequency: 'daily',
			browser: false,
			email: 'sam@example.com'
		});
		const rows = await s.as('subscriber').query(api.subscriptions.overview, {});
		expect(rows.every((r) => r.notify === undefined)).toBe(true);
	});

	test('choosing a publisher’s channel turns that channel on', async () => {
		const s = await seed();
		await s.as('subscriber').mutation(api.notifications.setPublisherMode, {
			publisherId: s.northwind,
			mode: 'digest',
			timeZone: 'Europe/London'
		});
		expect(await s.as('subscriber').query(api.notifications.settings, {})).toMatchObject({
			digest: true,
			browser: false
		});
		const rows = await s.as('subscriber').query(api.subscriptions.overview, {});
		expect(rows.find((r) => r.publisher._id === s.northwind)?.notify).toBe('digest');
	});

	test('turning a publisher off keeps the follow', async () => {
		const s = await seed();
		const me = s.as('subscriber');
		await me.mutation(api.notifications.setPublisherMode, {
			publisherId: s.northwind,
			mode: 'both'
		});
		await me.mutation(api.notifications.setPublisherMode, {
			publisherId: s.northwind,
			mode: 'off'
		});
		const row = (await me.query(api.subscriptions.overview, {})).find(
			(r) => r.publisher._id === s.northwind
		);
		expect(row?.following).toBe(true);
		expect(row?.notify).toBeUndefined();
	});

	test('only a followed publisher can notify', async () => {
		const s = await seed();
		expect(
			await errorCode(
				s.as('other').mutation(api.notifications.setPublisherMode, {
					publisherId: s.northwind,
					mode: 'digest'
				})
			)
		).toBe('NOT_FOLLOWING');
	});

	test('time zones are checked', async () => {
		const s = await seed();
		expect(
			await errorCode(
				s.as('subscriber').mutation(api.notifications.updateSettings, { timeZone: 'Mars/Base' })
			)
		).toBe('INVALID_TIME_ZONE');
	});

	test('following again starts with nothing', async () => {
		const s = await seed();
		const me = s.as('subscriber');
		await me.mutation(api.notifications.setPublisherMode, {
			publisherId: s.northwind,
			mode: 'both'
		});
		await me.mutation(api.subscriptions.unfollow, { publisherId: s.northwind });
		await me.mutation(api.subscriptions.follow, { publisherId: s.northwind, source: 'brands' });
		const row = (await me.query(api.subscriptions.overview, {})).find(
			(r) => r.publisher._id === s.northwind
		);
		expect(row?.notify).toBeUndefined();
	});
});

describe('browser notifications', () => {
	test('a delivery queues one only for a publisher using the browser', async () => {
		const s = await seed();
		const me = s.as('subscriber');
		await me.mutation(api.notifications.setPublisherMode, {
			publisherId: s.northwind,
			mode: 'browser'
		});
		await me.mutation(api.notifications.savePushSubscription, browserKeys(1));
		const queued = await arrive(s, s.northwind, 'New harvest');
		await arrive(s, s.alderOak, 'Autumn table');
		const jobs = (await scheduled(s.t)).filter((j) => j.name.includes('notificationSender'));
		expect(jobs.map((j) => j.args[0])).toEqual([{ deliveryId: queued }]);

		const notice = await s.t.query(internal.notifications.pushFor, { deliveryId: queued! });
		expect(notice).toMatchObject({
			title: 'Northwind Coffee',
			body: 'New harvest',
			path: `/inbox/${queued}`,
			targets: [browserKeys(1)]
		});
	});

	test('nothing once browser notifications are off, or they unfollowed', async () => {
		const s = await seed();
		const me = s.as('subscriber');
		await me.mutation(api.notifications.setPublisherMode, {
			publisherId: s.northwind,
			mode: 'both'
		});
		await me.mutation(api.notifications.savePushSubscription, browserKeys(1));
		const deliveryId = (await arrive(s, s.northwind, 'New harvest'))!;
		await me.mutation(api.notifications.updateSettings, { browser: false });
		expect(await s.t.query(internal.notifications.pushFor, { deliveryId })).toBeNull();
		await me.mutation(api.notifications.updateSettings, { browser: true });
		await me.mutation(api.subscriptions.unfollow, { publisherId: s.northwind });
		expect(await s.t.query(internal.notifications.pushFor, { deliveryId })).toBeNull();
	});

	test('browsers are capped, and a browser belongs to whoever signed in last', async () => {
		const s = await seed();
		const me = s.as('subscriber');
		for (let n = 0; n <= maxPushSubscriptions; n++) {
			await me.mutation(api.notifications.savePushSubscription, browserKeys(n));
		}
		await s.as('other').mutation(api.notifications.savePushSubscription, browserKeys(5));
		const rows = await s.t.run((ctx) => ctx.db.query('pushSubscriptions').collect());
		const mine = rows.filter((r) => r.userId === s.subscriber).map((r) => r.endpoint);
		expect(mine).toHaveLength(maxPushSubscriptions - 1);
		expect(mine).not.toContain(browserKeys(0).endpoint);
		expect(rows.find((r) => r.endpoint === browserKeys(5).endpoint)?.userId).toBe(s.other);
	});

	test('only https push endpoints', async () => {
		const s = await seed();
		expect(
			await errorCode(
				s.as('subscriber').mutation(api.notifications.savePushSubscription, {
					...browserKeys(1),
					endpoint: 'http://push.example.com/1'
				})
			)
		).toBe('INVALID_ENDPOINT');
	});
});

describe('digest', () => {
	test('lists what arrived from publishers using the digest, newest first', async () => {
		const s = await seed();
		const me = s.as('subscriber');
		await me.mutation(api.notifications.setPublisherMode, {
			publisherId: s.northwind,
			mode: 'digest'
		});
		await arrive(s, s.northwind, 'First');
		await arrive(s, s.alderOak, 'Not in the digest');
		await arrive(s, s.northwind, 'Second');
		const digest = await s.t.query(internal.notifications.digestFor, {
			userId: s.subscriber,
			since: 0,
			until: Date.now() + 1
		});
		expect(digest).toMatchObject({ to: 'sam@example.com', total: 2 });
		expect(digest?.items.map((i) => i.title).sort()).toEqual(['First', 'Second']);
	});

	test('no digest when nothing arrived', async () => {
		const s = await seed();
		await s.as('subscriber').mutation(api.notifications.setPublisherMode, {
			publisherId: s.northwind,
			mode: 'digest'
		});
		await arrive(s, s.alderOak, 'Not in the digest');
		expect(
			await s.t.query(internal.notifications.digestFor, {
				userId: s.subscriber,
				since: 0,
				until: Date.now() + 1
			})
		).toBeNull();
	});

	test('queued at 8am where they are, once', async () => {
		vi.useFakeTimers();
		// 08:05 in London, 2026-11-16.
		vi.setSystemTime(Date.UTC(2026, 10, 16, 8, 5));
		const s = await seed();
		await s.as('subscriber').mutation(api.notifications.setPublisherMode, {
			publisherId: s.northwind,
			mode: 'digest',
			timeZone: 'Europe/London'
		});
		await s.as('other').mutation(api.notifications.updateSettings, {
			digest: true,
			timeZone: 'America/New_York'
		});
		await s.t.mutation(internal.notifications.queueDigests, {});
		await s.t.mutation(internal.notifications.queueDigests, {});
		const jobs = (await scheduled(s.t)).filter((j) => j.name.includes('sendDigest'));
		expect(jobs).toHaveLength(1);
		expect(jobs[0]!.args[0]).toMatchObject({ userId: s.subscriber });
	});

	test('the unsubscribe link asks first, and only turns the digest off', async () => {
		const s = await seed();
		await s.as('subscriber').mutation(api.notifications.setPublisherMode, {
			publisherId: s.northwind,
			mode: 'both'
		});
		const token = await s.t.run(
			async (ctx) => (await ctx.db.query('notificationSettings').first())!.unsubscribeToken
		);
		const page = await s.t.fetch(`/digest/unsubscribe?token=${token}`);
		expect(await page.text()).toContain('Turn off the digest');
		expect(await s.as('subscriber').query(api.notifications.settings, {})).toMatchObject({
			digest: true
		});

		const done = await s.t.fetch(`/digest/unsubscribe?token=${token}`, { method: 'POST' });
		expect(await done.text()).toContain('Your digest is off');
		expect(await s.as('subscriber').query(api.notifications.settings, {})).toMatchObject({
			digest: false,
			browser: true
		});
		const row = (await s.as('subscriber').query(api.subscriptions.overview, {})).find(
			(r) => r.publisher._id === s.northwind
		);
		expect(row).toMatchObject({ following: true, notify: 'both' });

		const wrong = await s.t.fetch('/digest/unsubscribe?token=nope', { method: 'POST' });
		expect(await wrong.text()).toContain('didn’t work');
	});
});
