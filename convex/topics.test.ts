// Topics (issue 79): followers ask for only some of what a publisher writes about, and a send can
// be about some topics. Only what followers chose themselves counts, and publishers see totals.
import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { deliver } from './deliveries';
import { maxTopics, publisherCount, roundedCount, wants } from './lib/topics';
import schema from './schema';
import { modules } from './test.setup';

beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});

/** Alder & Oak with two topics, a draft to publish, and `followers` who get everything. */
async function seed({ followers = 10 } = {}) {
	const t = convexTest(schema, modules);
	const as = (clerkId: string) =>
		t.withIdentity({
			issuer: 'clerk',
			subject: clerkId,
			tokenIdentifier: `clerk|${clerkId}`,
			sid: `sess_${clerkId}`
		});
	const person = async (clerkId: string) => {
		const id = await t.run((ctx) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId })
		);
		return { id, as: as(clerkId) };
	};
	const { id: designerId, as: designer } = await person('designer');
	const { id: otherId, as: otherDesigner } = await person('other-designer');
	const publisher = (name: string, slug: string, createdBy: Id<'users'>) =>
		t.run(async (ctx) => {
			const publisherId = await ctx.db.insert('publishers', {
				name,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Test publisher.',
				createdBy,
				verifiedAt: 0
			});
			await ctx.db.insert('publisherMemberships', {
				publisherId,
				userId: createdBy,
				role: 'designer'
			});
			return publisherId;
		});
	const alderOak = await publisher('Alder & Oak', 'alder-oak', designerId);
	const birchLane = await publisher('Birch Lane', 'birch-lane', otherId);
	const topic = (name: string) =>
		designer.mutation(api.topics.add, { publisherId: alderOak, name, says: `About ${name}` });
	const dining = await topic('Dining');
	const storage = await topic('Storage');

	/** A new person following Alder & Oak, for `topics` or everything. */
	const follower = async (clerkId: string, topics?: Id<'topics'>[]) => {
		const { id, as } = await person(clerkId);
		await as.mutation(api.subscriptions.follow, {
			publisherId: alderOak,
			source: 'brands',
			...(topics ? { topics } : {})
		});
		return { id, as };
	};
	for (let i = 0; i < followers; i++) await follower(`everything-${i}`);

	const galleryId = await designer.mutation(api.templates.create, {
		publisherId: alderOak,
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
	const publish = (topics?: Id<'topics'>[], scheduledFor?: number) =>
		designer.action(api.campaigns.publish, {
			templateId,
			version: 1,
			subject: 'The autumn table',
			preheader: '',
			idempotencyKey: crypto.randomUUID(),
			topics,
			scheduledFor
		});
	const fanOut = () => t.finishAllScheduledFunctions(vi.runAllTimers);
	const received = async (userId: Id<'users'>) =>
		(await t.run((ctx) => ctx.db.query('inboxDeliveries').collect())).filter(
			(d) => d.subscriberId === userId
		).length;
	const choices = () => t.run((ctx) => ctx.db.query('topicChoices').collect());
	const campaign = (id: Id<'campaigns'>) => t.run(async (ctx) => (await ctx.db.get(id))!);
	return {
		t,
		as,
		person,
		designer,
		otherDesigner,
		alderOak,
		birchLane,
		dining,
		storage,
		topic,
		follower,
		templateId,
		promotionId,
		publish,
		fanOut,
		received,
		choices,
		campaign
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

test('who wants a send, and how its totals are shown', () => {
	const [a, b] = ['a', 'b'] as Id<'topics'>[];
	expect(wants(undefined, [a])).toBe(true);
	expect(wants([a], undefined)).toBe(true);
	expect(wants([a], [a, b])).toBe(true);
	expect(wants([a], [b])).toBe(false);
	expect(wants([], [a])).toBe(false);

	expect([9, 10, 7306].map(roundedCount)).toEqual([null, 10, 7300]);
	expect(publisherCount({}, 7306)).toBe(7306);
	expect(publisherCount({ topics: [a] }, 7306)).toBe(7300);
});

describe('the publisher’s list', () => {
	test('is added to, reworded and removed from by members only', async () => {
		const { designer, otherDesigner, alderOak, dining, storage } = await seed({ followers: 0 });
		await designer.mutation(api.topics.edit, {
			topicId: dining,
			name: '  Dining rooms ',
			says: 'Tables'
		});
		await designer.mutation(api.topics.remove, { topicId: storage });
		const { topics } = await designer.query(api.topics.list, { publisherId: alderOak });
		expect(topics).toEqual([{ _id: dining, name: 'Dining rooms', says: 'Tables', count: null }]);
		expect(await errorCode(designer.mutation(api.topics.remove, { topicId: storage }))).toBe(
			'NOT_FOUND'
		);

		const words = { name: 'Sales', says: 'Offers' };
		for (const refused of [
			otherDesigner.query(api.topics.list, { publisherId: alderOak }),
			otherDesigner.query(api.topics.audience, { publisherId: alderOak, topics: [dining] }),
			otherDesigner.mutation(api.topics.add, { publisherId: alderOak, ...words }),
			otherDesigner.mutation(api.topics.edit, { topicId: dining, ...words }),
			otherDesigner.mutation(api.topics.remove, { topicId: dining })
		]) {
			expect(await errorCode(refused)).toBe('FORBIDDEN');
		}
	});

	test('refuses empty or long words, a name twice, and a ninth topic', async () => {
		const { designer, alderOak, topic } = await seed({ followers: 0 });
		const add = (name: string, says = 'Something') =>
			designer.mutation(api.topics.add, { publisherId: alderOak, name, says });
		expect(await errorCode(add('  '))).toBe('INVALID');
		expect(await errorCode(add('x'.repeat(41)))).toBe('INVALID');
		expect(await errorCode(add('Sales', ''))).toBe('INVALID');
		expect(await errorCode(add('dining'))).toBe('NAME_TAKEN');
		for (let i = 2; i < maxTopics; i++) await topic(`Topic ${i}`);
		expect(await errorCode(add('One more'))).toBe('TOO_MANY');
	});

	test('counts who chose each, and gives no number under ten', async () => {
		const { designer, alderOak, dining, storage, follower } = await seed({ followers: 1 });
		for (let i = 0; i < 9; i++) await follower(`both-${i}`, [storage, dining]);
		const list = () => designer.query(api.topics.list, { publisherId: alderOak });
		expect(await list()).toMatchObject({ followers: 10, chose: null });
		await follower('dining', [dining]);
		expect(await list()).toMatchObject({
			followers: 11,
			chose: 10,
			topics: [
				{ name: 'Dining', count: 10 },
				{ name: 'Storage', count: null }
			]
		});
	});
});

describe('choosing topics', () => {
	test('is recorded with the follow, changed later, and kept in step with the totals', async () => {
		const { t, alderOak, dining, storage, follower, choices } = await seed({ followers: 0 });
		const ana = await follower('ana', [storage, dining, dining]);
		const ben = await follower('ben', [dining, storage]);
		// The same two topics in another order are one set.
		expect(await choices()).toMatchObject([{ count: 2 }]);

		const set = (topics: Id<'topics'>[] | null) =>
			ana.as.mutation(api.subscriptions.setTopics, { publisherId: alderOak, topics });
		await set([dining]);
		expect((await choices()).map((c) => c.count)).toEqual([1, 1]);
		const [row] = await ana.as.query(api.subscriptions.overview, {});
		expect(row.chosen).toEqual([dining]);
		expect(row.topics.map((topic) => topic.name)).toEqual(['Dining', 'Storage']);

		await set(null);
		expect((await ana.as.query(api.subscriptions.overview, {}))[0].chosen).toBeUndefined();
		await ben.as.mutation(api.subscriptions.unfollow, { publisherId: alderOak });
		expect(await choices()).toEqual([]);
		// What was agreed to stays on the ended follow's record.
		const past = await t.run((ctx) => ctx.db.query('subscriptions').collect());
		expect(past.find((s) => s.revokedAt !== undefined)?.topics).toEqual([dining, storage]);
	});

	test('refuses nothing at all, another brand’s topic, a removed one, and a non-follower', async () => {
		const { designer, otherDesigner, alderOak, birchLane, dining, storage, follower, person } =
			await seed({ followers: 0 });
		const theirs = await otherDesigner.mutation(api.topics.add, {
			publisherId: birchLane,
			name: 'Rugs',
			says: 'Rugs'
		});
		const ana = await follower('ana');
		const set = (topics: Id<'topics'>[]) =>
			ana.as.mutation(api.subscriptions.setTopics, { publisherId: alderOak, topics });
		expect(await errorCode(set([]))).toBe('INVALID');
		expect(await errorCode(set([dining, theirs]))).toBe('TOPICS_CHANGED');
		await designer.mutation(api.topics.remove, { topicId: storage });
		expect(await errorCode(set([storage]))).toBe('TOPICS_CHANGED');

		const { as: ben } = await person('ben');
		const follow = (topics: Id<'topics'>[]) =>
			ben.mutation(api.subscriptions.follow, { publisherId: alderOak, source: 'brands', topics });
		expect(await errorCode(follow([]))).toBe('INVALID');
		expect(
			await errorCode(
				ben.mutation(api.subscriptions.setTopics, { publisherId: alderOak, topics: [dining] })
			)
		).toBe('NOT_FOLLOWING');
		expect(await ben.query(api.subscriptions.overview, {})).toEqual([]);
	});

	test('the follow dialog reads a brand’s topics, without counts', async () => {
		const { t, alderOak, dining, storage, person } = await seed();
		const { as: ana } = await person('ana');
		const read = () => ana.query(api.topics.ofBrand, { publisherId: alderOak });
		expect(await read()).toEqual([
			{ _id: dining, name: 'Dining', says: 'About Dining' },
			{ _id: storage, name: 'Storage', says: 'About Storage' }
		]);
		await t.run((ctx) => ctx.db.patch(alderOak, { status: 'suspended' }));
		expect(await read()).toEqual([]);
	});

	test('is in the data export, and goes with the account', async () => {
		const { t, dining, follower, choices } = await seed({ followers: 0 });
		const ana = await follower('ana', [dining]);
		const { follows } = await ana.as.query(api.account.exportData, {});
		expect(follows).toMatchObject([{ topics: ['Dining'], topicsAt: expect.any(Number) }]);
		await ana.as.mutation(api.account.deleteMine, {});
		expect(await choices()).toEqual([]);
		const rows = await t.run((ctx) => ctx.db.query('subscriptions').collect());
		expect(rows.map((s) => s.topics)).toEqual([undefined]);
	});
});

describe('sending by topic', () => {
	test('reaches those who chose one of its topics and those who get everything', async () => {
		const s = await seed({ followers: 10 });
		const dining = await s.follower('dining', [s.dining]);
		const both = await s.follower('both', [s.dining, s.storage]);
		const storage = await s.follower('storage', [s.storage]);
		expect(
			await s.designer.query(api.topics.audience, { publisherId: s.alderOak, topics: [s.dining] })
		).toEqual({ total: 10, everything: 10 });

		const id = await s.publish([s.dining, s.dining]);
		await s.fanOut();
		expect(await s.campaign(id)).toMatchObject({
			status: 'published',
			topics: [s.dining],
			audience: 12,
			delivered: 12
		});
		expect(await Promise.all([dining, both, storage].map((p) => s.received(p.id)))).toEqual([
			1, 1, 0
		]);
		// `deliver` checks it too.
		await s.t.run(async (ctx) => {
			expect(await deliver(ctx, { campaignId: id, subscriberId: storage.id })).toBeNull();
		});

		// The publisher is told tens, everywhere.
		const { latest } = (await s.designer.query(api.campaigns.forDraft, {
			templateId: s.templateId
		}))!;
		expect(latest).toMatchObject({ audience: 10, delivered: 10, topics: ['Dining'] });
		const [row] = await s.designer.query(api.studio.promotions, { publisherId: s.alderOak });
		expect(row.delivered).toBe(10);
		const report = await s.designer.query(api.analytics.report, { promotionId: s.promotionId });
		expect(report.totals.delivered).toBe(10);
	});

	test('a send to everyone reaches every follower, whatever they chose', async () => {
		const s = await seed({ followers: 1 });
		const storage = await s.follower('storage', [s.storage]);
		const id = await s.publish();
		await s.fanOut();
		expect(await s.received(storage.id)).toBe(1);
		expect(await s.campaign(id)).toMatchObject({ audience: 2, delivered: 2 });
	});

	test('needs ten people, and topics the publisher lists', async () => {
		const s = await seed({ followers: 8 });
		await s.follower('storage', [s.storage]);
		await s.follower('dining', [s.dining]);
		expect(await errorCode(s.publish([s.dining]))).toBe('GROUP_TOO_SMALL');
		expect(await errorCode(s.publish([]))).toBe('INVALID');
		await s.designer.mutation(api.topics.remove, { topicId: s.storage });
		expect(await errorCode(s.publish([s.dining, s.storage]))).toBe('TOPICS_CHANGED');
		expect(await s.t.run((ctx) => ctx.db.query('campaigns').collect())).toEqual([]);
	});

	test('a scheduled one goes by what followers want when it starts', async () => {
		const s = await seed({ followers: 10 });
		const ana = await s.follower('ana', [s.dining]);
		const ben = await s.follower('ben', [s.storage]);
		const id = await s.publish([s.dining], Date.now() + 3_600_000);
		const set = (who: typeof ana, topics: Id<'topics'>[]) =>
			who.as.mutation(api.subscriptions.setTopics, { publisherId: s.alderOak, topics });
		await set(ana, [s.storage]);
		await set(ben, [s.dining, s.storage]);
		await s.follower('cleo', [s.dining]);
		await s.fanOut();
		expect(await s.received(ana.id)).toBe(0);
		expect(await s.received(ben.id)).toBe(1);
		expect(await s.campaign(id)).toMatchObject({ audience: 12, delivered: 12 });
	});

	test('someone whose topics were all removed is not switched to everything', async () => {
		const s = await seed({ followers: 10 });
		const ana = await s.follower('ana', [s.storage]);
		await s.designer.mutation(api.topics.remove, { topicId: s.storage });
		const [row] = await ana.as.query(api.subscriptions.overview, {});
		expect(row).toMatchObject({ chosen: [], topics: [{ name: 'Dining' }] });
		await s.publish([s.dining]);
		await s.fanOut();
		expect(await s.received(ana.id)).toBe(0);
	});
});
