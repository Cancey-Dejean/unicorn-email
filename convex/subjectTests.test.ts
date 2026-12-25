// Subject tests (issue 79): two subjects go to a random part of a send's followers, and the one
// opened more to the rest. Everyone gets the promotion once, and publishers see totals.
import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import {
	eachOf,
	minimumTested,
	sameSubject,
	smallestShare,
	testGroup,
	winnerOf
} from './lib/subjects';
import schema from './schema';
import { modules } from './test.setup';

const hour = 60 * 60_000;
const [subjectA, subjectB] = ['The autumn table', 'Solid oak, 20% off'];

beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});

/** Alder & Oak, verified unless `verified` is false, with a draft and `followers` followers. */
async function seed({ followers = 600, verified = true } = {}) {
	const t = convexTest(schema, modules);
	const as = (clerkId: string) =>
		t.withIdentity({
			issuer: 'clerk',
			subject: clerkId,
			tokenIdentifier: `clerk|${clerkId}`,
			sid: `sess_${clerkId}`
		});
	const user = (clerkId: string) => ({ tokenIdentifier: `clerk|${clerkId}`, clerkId });
	const publisherId = await t.run(async (ctx) => {
		const designerId = await ctx.db.insert('users', user('designer'));
		await ctx.db.insert('users', user('stranger'));
		const id = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Test publisher.',
			createdBy: designerId,
			...(verified ? { verifiedAt: 0 } : {})
		});
		await ctx.db.insert('publisherMemberships', {
			publisherId: id,
			userId: designerId,
			role: 'designer'
		});
		for (let i = 0; i < followers; i++) {
			await ctx.db.insert('subscriptions', {
				subscriberId: await ctx.db.insert('users', user(`follower-${i}`)),
				publisherId: id,
				consentedAt: 0,
				source: 'brands'
			});
		}
		return id;
	});
	const designer = as('designer');
	const galleryId = await designer.mutation(api.templates.create, {
		publisherId,
		name: 'Seasonal'
	});
	await designer.mutation(api.templates.autosave, {
		templateId: galleryId,
		expectedVersion: 1,
		html: '<h1>Autumn</h1>',
		css: 'h1{color:brown}'
	});
	const { templateId, promotionId } = await designer.mutation(api.templates.startPromotion, {
		templateId: galleryId,
		title: 'Autumn table'
	});
	const publish = (
		test: { subject?: string; share?: number; hours?: number } = {},
		scheduledFor?: number
	) =>
		designer.action(api.campaigns.publish, {
			templateId,
			version: 1,
			subject: subjectA,
			preheader: '',
			idempotencyKey: crypto.randomUUID(),
			scheduledFor,
			test: { subject: subjectB, share: 50, hours: 4, ...test }
		});
	/** Runs what is due within `ms`, and everything that follows from it at once. */
	const pass = async (ms = 1) => {
		vi.advanceTimersByTime(ms);
		await t.finishInProgressScheduledFunctions();
		for (let i = 0; i < 5; i++) {
			vi.advanceTimersByTime(1);
			await t.finishInProgressScheduledFunctions();
		}
	};
	const campaign = (id: Id<'campaigns'>) => t.run(async (ctx) => (await ctx.db.get(id))!);
	const deliveries = () => t.run((ctx) => ctx.db.query('inboxDeliveries').collect());
	const got = async (title: string) => (await deliveries()).filter((d) => d.title === title);
	/** The first `n` who got `title` open it, each twice. */
	const open = async (title: string, n: number) => {
		for (const delivery of (await got(title)).slice(0, n)) {
			const reader = await t.run(async (ctx) => (await ctx.db.get(delivery.subscriberId))!);
			for (let i = 0; i < 2; i++) {
				await as(reader.clerkId!).mutation(api.inbox.opened, { deliveryId: delivery._id });
			}
		}
	};
	const report = async () => await designer.query(api.analytics.report, { promotionId });
	const currentTitle = () =>
		t.run(async (ctx) => {
			const { currentRevisionId } = (await ctx.db.get(promotionId))!;
			return currentRevisionId && (await ctx.db.get(currentRevisionId))!.title;
		});
	return {
		t,
		as,
		designer,
		publisherId,
		templateId,
		promotionId,
		publish,
		pass,
		campaign,
		deliveries,
		got,
		open,
		report,
		currentTitle
	};
}

async function errorCode(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return ((error as ConvexError<{ code: string }>).data as { code: string }).code;
}

describe('the rules', () => {
	test('how many a test needs', () => {
		expect(eachOf(18_400, 20)).toBe(1840);
		expect(minimumTested).toBe(400);
		expect([399, 400, 1000, 2000].map(smallestShare)).toEqual([null, 50, 20, 10]);
		expect(sameSubject(' The Table', 'the table ')).toBe(true);
	});

	test('the draw is even, steady and different for each send', () => {
		const people = Array.from({ length: 20_000 }, (_, i) => `person${i}`);
		const draw = (send: string) => people.map((id) => testGroup(send, id, 20));
		const first = draw('one');
		expect(draw('one')).toEqual(first);
		for (const subject of [0, 1]) {
			const share = first.filter((g) => g === subject).length / people.length;
			expect(share).toBeGreaterThan(0.09);
			expect(share).toBeLessThan(0.11);
		}
		// Being in one send's test says nothing about being in the next one's.
		const second = draw('two');
		const both = people.filter((_, i) => first[i] !== null && second[i] !== null).length;
		expect(both / people.length).toBeGreaterThan(0.03);
		expect(both / people.length).toBeLessThan(0.05);
	});

	test('a winner needs a gap that chance wouldn’t make', () => {
		expect(winnerOf([1840, 1840], [699, 810])).toEqual({ chosen: 1, clear: true });
		expect(winnerOf([1840, 1840], [810, 699])).toEqual({ chosen: 0, clear: true });
		expect(winnerOf([1840, 1840], [702, 718])).toEqual({ chosen: 0, clear: false });
		expect(winnerOf([100, 100], [0, 0])).toEqual({ chosen: 0, clear: false });
		expect(winnerOf([100, 100], [100, 100])).toEqual({ chosen: 0, clear: false });
		expect(winnerOf([0, 200], [0, 100])).toEqual({ chosen: 0, clear: false });
	});
});

describe('a test', () => {
	test('sends the subject opened more to the rest, once each', { timeout: 30_000 }, async () => {
		const s = await seed();
		const id = await s.publish();
		await s.pass();

		// Only those drawn have it, and the send waits.
		const [a, b] = [(await s.got(subjectA)).length, (await s.got(subjectB)).length];
		expect(a).toBeGreaterThan(100);
		expect(b).toBeGreaterThan(100);
		expect(await s.campaign(id)).toMatchObject({
			status: 'publishing',
			delivered: a + b,
			subjectTest: { delivered: [a, b] }
		});
		expect(await s.currentTitle()).toBe(subjectA);
		expect((await s.report()).test).toMatchObject({ state: 'waiting', rest: 600 - a - b });

		await s.open(subjectA, 5);
		await s.open(subjectB, 60);
		expect((await s.report()).test?.subjects).toEqual([
			{ title: subjectA, delivered: a, opened: null },
			{ title: subjectB, delivered: b, opened: 60 }
		]);

		await s.pass(3 * hour);
		expect((await s.deliveries()).length).toBe(a + b);
		await s.pass(hour);
		const all = await s.deliveries();
		expect(all.length).toBe(600);
		expect(new Set(all.map((d) => d.subscriberId)).size).toBe(600);
		expect((await s.got(subjectA)).length).toBe(a);
		expect(await s.campaign(id)).toMatchObject({ status: 'published', delivered: 600 });
		expect(await s.currentTitle()).toBe(subjectB);

		// Later opens count for the send, and leave the test's numbers as they were.
		await s.open(subjectA, 40);
		const { totals, test: result, title } = await s.report();
		expect(title).toBe(subjectB);
		expect(totals).toMatchObject({ delivered: 600, opened: 100 });
		expect(result).toMatchObject({ state: 'chosen', chosen: 1, how: 'opened', rest: 600 - a - b });
		expect(result?.subjects[0].opened).toBeNull();
	});

	test('sends A when it’s too close to call', async () => {
		const s = await seed();
		const id = await s.publish();
		await s.pass();
		await s.open(subjectA, 20);
		await s.open(subjectB, 22);
		await s.pass(4 * hour);
		expect((await s.campaign(id)).subjectTest?.result).toMatchObject({
			chosen: 0,
			how: 'close',
			opened: [20, 22]
		});
		expect(await s.currentTitle()).toBe(subjectA);
		expect((await s.deliveries()).length).toBe(600);
	});

	test('can be ended early by a member, once, and the timer then does nothing', async () => {
		const s = await seed();
		const id = await s.publish();
		const send = { campaignId: id, subject: 1 as const };
		// Its copies aren't all out yet.
		expect(await errorCode(s.designer.mutation(api.campaigns.sendSubject, send))).toBe(
			'WRONG_STATUS'
		);
		await s.pass();
		expect(await errorCode(s.as('stranger').mutation(api.campaigns.sendSubject, send))).toBe(
			'FORBIDDEN'
		);
		await s.designer.mutation(api.campaigns.sendSubject, send);
		expect(await errorCode(s.designer.mutation(api.campaigns.sendSubject, send))).toBe(
			'WRONG_STATUS'
		);
		await s.pass();
		expect((await s.campaign(id)).subjectTest?.result).toMatchObject({ chosen: 1, how: 'picked' });
		await s.pass(5 * hour);
		expect((await s.deliveries()).length).toBe(600);
		expect(await s.campaign(id)).toMatchObject({ status: 'published', delivered: 600 });
	});

	test('paused past its end, waits for Resume to choose', { timeout: 30_000 }, async () => {
		const s = await seed();
		const id = await s.publish();
		await s.pass();
		const out = (await s.deliveries()).length;
		// Resumed in time, it goes on waiting.
		await s.designer.mutation(api.campaigns.pause, { campaignId: id });
		await s.designer.mutation(api.campaigns.resume, { campaignId: id });
		await s.pass(hour);
		expect((await s.deliveries()).length).toBe(out);

		await s.designer.mutation(api.campaigns.pause, { campaignId: id });
		expect((await s.report()).test?.state).toBe('paused');
		await s.pass(4 * hour);
		expect((await s.deliveries()).length).toBe(out);
		await s.designer.mutation(api.campaigns.resume, { campaignId: id });
		await s.pass();
		expect((await s.deliveries()).length).toBe(600);
		expect((await s.campaign(id)).status).toBe('published');
	});

	test('stopped, never reaches the rest', async () => {
		const s = await seed();
		const id = await s.publish();
		await s.pass();
		const out = (await s.deliveries()).length;
		await s.designer.mutation(api.campaigns.pause, { campaignId: id });
		await s.designer.mutation(api.campaigns.cancel, { campaignId: id });
		await s.pass(5 * hour);
		expect((await s.deliveries()).length).toBe(out);
		expect((await s.report()).test?.state).toBe('stopped');
	});

	test('skips whoever unfollowed while it ran', { timeout: 30_000 }, async () => {
		const s = await seed();
		await s.publish();
		await s.pass();
		const has = new Set((await s.deliveries()).map((d) => d.subscriberId));
		const left = await s.t.run(async (ctx) => {
			const waiting = (await ctx.db.query('subscriptions').collect()).find(
				(row) => !has.has(row.subscriberId)
			)!;
			await ctx.db.patch(waiting._id, { revokedAt: Date.now() });
			return waiting.subscriberId;
		});
		await s.pass(4 * hour);
		const all = await s.deliveries();
		expect(all.length).toBe(599);
		expect(all.some((d) => d.subscriberId === left)).toBe(false);
	});

	test(
		'scheduled, starts at its time; the watchdog leaves a waiting one alone',
		{ timeout: 30_000 },
		async () => {
			const s = await seed();
			const id = await s.publish({}, Date.now() + 2 * hour);
			await s.pass();
			expect((await s.deliveries()).length).toBe(0);
			await s.pass(2 * hour);
			const out = (await s.deliveries()).length;
			expect(out).toBeGreaterThan(200);
			await s.pass(hour);
			await s.t.mutation(internal.fanout.resumeStalled, {});
			await s.pass();
			expect((await s.deliveries()).length).toBe(out);
			await s.pass(3 * hour);
			expect((await s.campaign(id)).status).toBe('published');
		}
	);
});

describe('publishing with a test', () => {
	test('refuses the same subject, an empty one, odd settings and too few people', async () => {
		const s = await seed({ followers: 400 });
		expect(await errorCode(s.publish({ subject: ' the AUTUMN table' }))).toBe('INVALID');
		expect(await errorCode(s.publish({ subject: ' ' }))).toBe('INVALID');
		expect(await errorCode(s.publish({ share: 33 }))).toBe('INVALID');
		expect(await errorCode(s.publish({ share: 100 }))).toBe('INVALID');
		expect(await errorCode(s.publish({ hours: 3 }))).toBe('INVALID');
		expect(await errorCode(s.publish({ share: 45 }))).toBe('TEST_TOO_SMALL');
		// Nothing was made by any of them.
		expect(await s.t.run((ctx) => ctx.db.query('campaigns').collect())).toEqual([]);
		expect(await s.t.run((ctx) => ctx.db.query('publicationRevisions').collect())).toEqual([]);
		await s.publish();
	});

	test('from a new publisher, shows admins both subjects before anything goes out', async () => {
		const s = await seed({ followers: 400, verified: false });
		await s.publish();
		await s.pass(5 * hour);
		expect((await s.deliveries()).length).toBe(0);
		await s.t.run(async (ctx) => {
			const userId = await ctx.db.insert('users', {
				tokenIdentifier: 'clerk|admin',
				clerkId: 'admin'
			});
			await ctx.db.insert('platformRoles', { userId, role: 'superadmin' });
		});
		const [held] = await s.as('admin').query(api.admin.queue, {});
		expect(held.title).toBe(subjectA);
		expect(held.why).toContain(`Also tests the subject “${subjectB}”`);
	});

	test('shows as testing in the studio until a subject is chosen', async () => {
		const s = await seed();
		await s.publish();
		await s.pass();
		const row = async () =>
			(await s.designer.query(api.studio.promotions, { publisherId: s.publisherId }))[0];
		expect(await row()).toMatchObject({ status: 'publishing', testing: true });
		const { latest } = (await s.designer.query(api.campaigns.forDraft, {
			templateId: s.templateId
		}))!;
		expect(latest?.test).toMatchObject({ share: 50, hours: 4, endsAt: expect.any(Number) });
		await s.pass(4 * hour);
		expect(await row()).toMatchObject({ status: 'published', testing: false });
	});
});
