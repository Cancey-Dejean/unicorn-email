// The fan-out load test (issue 80), at a size convex-test can run: it sets up, fans out through
// the real fan-out, reports, and tears down everything it made.
import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import { batchSize } from './fanout';
import { inboxBatch, seedBatch } from './loadTest';
import schema from './schema';
import { modules } from './test.setup';

beforeEach(() => {
	vi.useFakeTimers();
	vi.stubEnv('LOAD_TEST', 'on');
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllEnvs();
});

const tables = [
	'users',
	'publishers',
	'subscriptions',
	'followerCounts',
	'promotions',
	'publicationRevisions',
	'renderArtifacts',
	'campaigns',
	'deliveryJobs',
	'inboxDeliveries'
] as const;

/** Over a thousand followers made, sent to and deleted: about a second here, five or more on CI. */
const slowTest = 30_000;

describe('load test', () => {
	test(
		'fans out to every follower, reports it, and tears down everything it made',
		async () => {
			const t = convexTest(schema, modules);
			const followers = seedBatch + batchSize + 3;
			await t.mutation(internal.loadTest.setUp, { followers });
			await t.finishAllScheduledFunctions(vi.runAllTimers);
			expect(await t.query(internal.loadTest.report, {})).toMatchObject({
				followers,
				campaign: null
			});

			// Admin user search and first admin set-up find followers without reading them all.
			const lookup = (args: { search?: string; email?: string }) =>
				t.query(internal.loadTest.adminLookup, args);
			const last = followers - 1;
			expect(await lookup({})).toMatchObject({ found: 100, more: true });
			expect(await lookup({ search: `load follower ${last}` })).toEqual({
				found: 1,
				more: false,
				first: `Load Follower ${last}`
			});
			expect(await lookup({ search: 'follower' })).toMatchObject({ found: 100, more: true });
			expect(await lookup({ email: `load-test-${last}@example.invalid` })).toMatchObject({
				found: 1
			});

			await t.mutation(internal.loadTest.start, {});
			await t.finishAllScheduledFunctions(vi.runAllTimers);
			expect(await t.query(internal.loadTest.report, {})).toMatchObject({
				followers,
				campaign: {
					status: 'published',
					audience: followers,
					delivered: followers,
					batches: Math.ceil(followers / batchSize),
					attempts: 0,
					lastError: null
				}
			});

			await t.mutation(internal.loadTest.tearDown, {});
			await t.finishAllScheduledFunctions(vi.runAllTimers);
			const left = await t.run(async (ctx) =>
				Object.fromEntries(
					await Promise.all(
						tables.map(async (table) => [table, (await ctx.db.query(table).collect()).length])
					)
				)
			);
			expect(left).toEqual(Object.fromEntries(tables.map((table) => [table, 0])));
			expect(await t.query(internal.loadTest.report, {})).toEqual({ publisher: null });
		},
		slowTest
	);

	test("fills follower 0's inbox, which it can page through, and tears it down", async () => {
		const t = convexTest(schema, modules);
		await t.mutation(internal.loadTest.setUp, { followers: 1 });
		await t.finishAllScheduledFunctions(vi.runAllTimers);
		const deliveries = inboxBatch + 7;
		await t.mutation(internal.loadTest.setUpInbox, { deliveries });
		await t.finishAllScheduledFunctions(vi.runAllTimers);
		expect(await t.query(internal.loadTest.report, {})).toMatchObject({
			campaign: { status: 'published', delivered: deliveries }
		});

		const owner = t.withIdentity({
			issuer: 'load-test',
			subject: '0',
			tokenIdentifier: 'load-test|0'
		});
		const page = await owner.query(api.inbox.list, {
			folder: 'inbox',
			paginationOpts: { numItems: 25, cursor: null }
		});
		// Newest first; every 10th is archived, so the newest in the inbox is the last made.
		expect(page.page).toHaveLength(25);
		expect(page.page[0].title).toBe(`Load test ${deliveries - 1}`);
		const favorites = await owner.query(api.inbox.list, {
			folder: 'favorites',
			paginationOpts: { numItems: 100, cursor: null }
		});
		expect(favorites.page).toHaveLength(Math.ceil(deliveries / 50));
		// The folder counts are stored as it's made, and match the deliveries.
		const counted = (n: (i: number) => boolean) =>
			Array.from({ length: deliveries }, (_, i) => i).filter(n).length;
		expect(await owner.query(api.inbox.counts, {})).toEqual({
			inbox: counted((i) => i % 10 !== 0),
			unread: counted((i) => i % 10 !== 0 && i % 3 !== 0),
			favorites: counted((i) => i % 50 === 0),
			archive: counted((i) => i % 10 === 0),
			deleted: 0
		});

		await t.mutation(internal.loadTest.tearDown, {});
		await t.finishAllScheduledFunctions(vi.runAllTimers);
		const left = await t.run(async (ctx) => ({
			deliveries: (await ctx.db.query('inboxDeliveries').collect()).length,
			users: (await ctx.db.query('users').collect()).length,
			inboxCounts: (await ctx.db.query('inboxCounts').collect()).length
		}));
		expect(left).toEqual({ deliveries: 0, users: 0, inboxCounts: 0 });
	});

	test('runs only where LOAD_TEST is on, and one at a time', async () => {
		const t = convexTest(schema, modules);
		await t.mutation(internal.loadTest.setUp, { followers: 1 });
		const code = (promise: Promise<unknown>) =>
			promise.then(
				() => null,
				(e: ConvexError<{ code: string }>) => e.data.code
			);
		expect(await code(t.mutation(internal.loadTest.setUp, { followers: 1 }))).toBe('CONFLICT');
		vi.stubEnv('LOAD_TEST', '');
		expect(await code(t.mutation(internal.loadTest.start, {}))).toBe('NOT_AVAILABLE');
		expect(await code(t.mutation(internal.loadTest.tearDown, {}))).toBe('NOT_AVAILABLE');
	});
});
