import { convexTest } from 'convex-test';
import { afterEach, beforeEach, expect, test, vi } from 'vite-plus/test';
import { internal } from './_generated/api';
import { deliver } from './deliveries';
import { followerCount } from './lib/followers';
import { smallestShare } from './lib/subjects';
import { audienceOf } from './lib/topicCounts';
import { publishRevision, storeArtifact } from './promotions';
import schema from './schema';
import { recordConsent } from './subscriptions';
import { modules } from './test.setup';

// Made-up followers for trying topic sends and two-subject tests on development.

const slug = 'alder-oak';

beforeEach(() => {
	vi.useFakeTimers();
	vi.stubEnv('SITE_URL', 'http://localhost:41873');
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllEnvs();
});

async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const real = await ctx.db.insert('users', { tokenIdentifier: 'clerk|r', clerkId: 'user_r' });
		const publisherId = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug,
			status: 'approved',
			category: 'Home',
			description: 'Test publisher.',
			createdBy: real
		});
		const topic = (name: string) => ctx.db.insert('topics', { publisherId, name, says: name });
		const topics = [await topic('New furniture'), await topic('Workshop stories')] as const;
		await recordConsent(ctx, { subscriberId: real, publisherId, source: 'brands' });
		return { real, publisherId, topics };
	});
	const settle = () => t.finishAllScheduledFunctions(vi.runAllTimers);
	return { t, settle, ...ids };
}

test('adds them once, split over the topics, enough to test two subjects', async () => {
	const { t, settle, publisherId, topics } = await seed();
	for (let run = 0; run < 2; run++) {
		await t.mutation(internal.testFollowers.add, { slug, total: 440 });
		await settle();
	}
	await t.run(async (ctx) => {
		expect(await followerCount(ctx, publisherId)).toBe(441);
		// Everything, that topic, and both; and the real follower, who gets everything.
		expect(await audienceOf(ctx, publisherId, [topics[0]])).toBe(331);
		expect(await audienceOf(ctx, publisherId, [topics[1]])).toBe(331);
		expect(await ctx.db.query('notificationSettings').collect()).toEqual([]);
	});
	expect(smallestShare(441)).not.toBeNull();
});

/** Sends the real follower and one test follower a copy, in a test of two subjects. */
async function send({ t, real, publisherId }: Awaited<ReturnType<typeof seed>>) {
	return await t.run(async (ctx) => {
		const promotionId = await ctx.db.insert('promotions', {
			publisherId,
			title: 'A',
			createdBy: real,
			status: 'active'
		});
		const artifactId = await storeArtifact(ctx, { publisherId, html: '<p>Hi</p>', css: '' });
		const revision = (title: string) =>
			publishRevision(ctx, { promotionId, artifactId, title, preheader: '', publishedBy: real });
		const [a, b] = [await revision('A'), await revision('B')];
		const campaignId = await ctx.db.insert('campaigns', {
			publisherId,
			promotionId,
			revisionId: a,
			createdBy: real,
			status: 'publishing',
			idempotencyKey: 'k',
			audience: 0,
			delivered: 0,
			startedAt: 0,
			subjectTest: { revisionIds: [a, b], share: 50, hours: 2, delivered: [0, 0] }
		});
		const follows = await ctx.db.query('subscriptions').collect();
		for (const { subscriberId } of follows) await deliver(ctx, { campaignId, subscriberId });
		return campaignId;
	});
}

test('opens only test followers’ copies', async () => {
	const s = await seed();
	await s.t.mutation(internal.testFollowers.add, { slug, total: 8 });
	await send(s);
	expect(await s.t.mutation(internal.testFollowers.open, { slug, a: 100, b: 100 })).toEqual({
		a: 8,
		b: 0
	});
	const opened = await s.t.run((ctx) => ctx.db.query('inboxDeliveries').collect());
	expect(opened.filter((d) => d.openedAt === undefined).map((d) => d.subscriberId)).toEqual([
		s.real
	]);
});

test('removing them leaves the real follower, their copies and the right totals', async () => {
	const s = await seed();
	const { t, settle, publisherId, real, topics } = s;
	await t.mutation(internal.testFollowers.add, { slug, total: 120 });
	await settle();
	await send(s);
	await t.mutation(internal.testFollowers.remove, { slug });
	await settle();
	await t.run(async (ctx) => {
		expect((await ctx.db.query('users').collect()).map((u) => u._id)).toEqual([real]);
		expect(await ctx.db.query('subscriptions').collect()).toHaveLength(1);
		expect((await ctx.db.query('inboxDeliveries').collect()).map((d) => d.subscriberId)).toEqual([
			real
		]);
		expect(await ctx.db.query('topicChoices').collect()).toEqual([]);
		expect(await followerCount(ctx, publisherId)).toBe(1);
		expect(await audienceOf(ctx, publisherId, [topics[0]])).toBe(1);
	});
});

test('refused anywhere but on a local development app', async () => {
	const { t } = await seed();
	for (const site of ['https://unicornemail.com', '']) {
		vi.stubEnv('SITE_URL', site);
		await expect(t.mutation(internal.testFollowers.add, { slug, total: 1 })).rejects.toThrow();
		await expect(t.mutation(internal.testFollowers.open, { slug, a: 1, b: 1 })).rejects.toThrow();
		await expect(t.mutation(internal.testFollowers.remove, { slug })).rejects.toThrow();
	}
});
