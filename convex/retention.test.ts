// The retention clean-up (issue 80, docs/retention.md).
import { convexTest } from 'convex-test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { internal } from './_generated/api';
import { keep, purgeBatch } from './retention';
import schema from './schema';
import { modules } from './test.setup';

const day = 24 * 60 * 60_000;

beforeEach(() => {
	vi.useFakeTimers({ now: new Date('2026-11-30T12:00:00Z') });
});
afterEach(() => {
	vi.useRealTimers();
});

async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const userId = await ctx.db.insert('users', { tokenIdentifier: 'clerk|d', clerkId: 'd' });
		const publisherId = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Test publisher.',
			createdBy: userId
		});
		const templateId = await ctx.db.insert('templates', {
			publisherId,
			name: 'Winter',
			html: '',
			css: '',
			version: 1,
			createdBy: userId,
			updatedBy: userId,
			updatedAt: 0
		});
		return { userId, publisherId, templateId };
	});
	return { t, ...ids };
}

const counts = (t: Awaited<ReturnType<typeof seed>>['t']) =>
	t.run(async (ctx) => ({
		rateLimits: (await ctx.db.query('rateLimits').collect()).map((r) => r.key),
		adminReverifications: (await ctx.db.query('adminReverifications').collect()).map((r) => r.sid),
		interactivePreviews: (await ctx.db.query('interactivePreviews').collect()).map(
			(r) => r.version
		),
		tailwindBuilds: (await ctx.db.query('tailwindBuilds').collect()).map((r) => r.key)
	}));

describe('retention clean-up', () => {
	test('deletes only what no longer does anything', async () => {
		const { t, userId, publisherId, templateId } = await seed();
		// Cached builds are aged by when they were made: this one, past the cache's age.
		await t.run((ctx) => ctx.db.insert('tailwindBuilds', { key: 'old', css: '' }));
		vi.setSystemTime(Date.now() + keep.tailwindBuilds + day);
		const now = Date.now();
		await t.run(async (ctx) => {
			await ctx.db.insert('tailwindBuilds', { key: 'new', css: '' });
			await ctx.db.insert('rateLimits', { key: 'full', fullAt: now - 1 });
			await ctx.db.insert('rateLimits', { key: 'spent', fullAt: now + 60_000 });
			await ctx.db.insert('adminReverifications', {
				userId,
				sid: 'old',
				verifiedAt: now - keep.adminReverifications - 1
			});
			await ctx.db.insert('adminReverifications', {
				userId,
				sid: 'recent',
				verifiedAt: now - day / 2
			});
			const preview = { templateId, publisherId, html: '', css: '', manifest: [] };
			await ctx.db.insert('interactivePreviews', {
				...preview,
				version: 'stale',
				updatedAt: now - keep.interactivePreviews - 1
			});
			await ctx.db.insert('interactivePreviews', { ...preview, version: 'fresh', updatedAt: now });
		});
		await t.mutation(internal.retention.purge, {});

		expect(await counts(t)).toEqual({
			rateLimits: ['spent'],
			adminReverifications: ['recent'],
			interactivePreviews: ['fresh'],
			tailwindBuilds: ['new']
		});
	});

	test('a backlog is cleared in batches', async () => {
		const { t } = await seed();
		await t.run(async (ctx) => {
			for (let i = 0; i < purgeBatch + 20; i++) {
				await ctx.db.insert('rateLimits', { key: `k${i}`, fullAt: 0 });
			}
		});
		expect(await t.mutation(internal.retention.purge, {})).toMatchObject({
			rateLimits: purgeBatch
		});
		await t.finishAllScheduledFunctions(vi.runAllTimers);
		expect((await counts(t)).rateLimits).toEqual([]);
	});
});
