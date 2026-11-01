import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import { internal } from './_generated/api';
import { rateLimits } from './lib/rateLimits';
import { tailwindImport } from './lib/tailwind';
import schema from './schema';
import { modules } from './test.setup';

/** A test deployment with one publisher to compile for. */
async function seed() {
	const t = convexTest(schema, modules);
	const publisherId = await t.run(async (ctx) => {
		const createdBy = await ctx.db.insert('users', { tokenIdentifier: 'clerk|d', clerkId: 'd' });
		return await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Test publisher.',
			createdBy
		});
	});
	return { t, publisherId };
}

describe('compileForPublish', () => {
	test('uncached compiles are limited per publisher; cached ones and plain CSS never are', async () => {
		const { t, publisherId } = await seed();
		const source = { publisherId, html: '<p class="flex">x</p>', css: tailwindImport };
		await t.action(internal.tailwind.compileForPublish, source);
		const { limit } = rateLimits.compile;
		await t.run(async (ctx) => {
			const row = (await ctx.db.query('rateLimits').first())!;
			await ctx.db.patch(row._id, { fullAt: Date.now() + 60 * 60_000 });
		});

		// A cache hit and plain CSS still pass with the allowance used up.
		await t.action(internal.tailwind.compileForPublish, source);
		await t.action(internal.tailwind.compileForPublish, { ...source, css: 'p { color: red }' });

		const refused = await t
			.action(internal.tailwind.compileForPublish, { ...source, html: '<p class="grid">y</p>' })
			.catch((e: ConvexError<{ code: string; action: string; limit: number }>) => e.data);
		expect(refused).toMatchObject({ code: 'RATE_LIMITED', action: 'compile', limit });
	});

	test('compiles Tailwind source once, and serves the same source from the cache', async () => {
		const { t, publisherId } = await seed();
		const source = { publisherId, html: '<p class="text-fuchsia-700">Hi</p>', css: tailwindImport };

		const first = await t.action(internal.tailwind.compileForPublish, source);
		expect(first).toMatchObject({ ok: true, css: expect.stringContaining('.text-fuchsia-700') });
		const again = await t.action(internal.tailwind.compileForPublish, source);
		expect(again).toEqual(first);
		expect(await t.run((ctx) => ctx.db.query('tailwindBuilds').collect())).toHaveLength(1);

		// A new class is a new build.
		await t.action(internal.tailwind.compileForPublish, {
			...source,
			html: '<p class="flex">x</p>'
		});
		expect(await t.run((ctx) => ctx.db.query('tailwindBuilds').collect())).toHaveLength(2);
	});

	test('plain CSS passes through and nothing is cached', async () => {
		const { t, publisherId } = await seed();
		const result = await t.action(internal.tailwind.compileForPublish, {
			publisherId,
			html: '<p class="flex">x</p>',
			css: 'p { color: red }'
		});
		expect(result).toEqual({ ok: true, css: 'p { color: red }' });
		expect(await t.run((ctx) => ctx.db.query('tailwindBuilds').collect())).toEqual([]);
	});

	test('@plugin is refused with its place, and nothing is cached', async () => {
		const { t, publisherId } = await seed();
		const result = await t.action(internal.tailwind.compileForPublish, {
			publisherId,
			html: '',
			css: `${tailwindImport}\n@plugin "@tailwindcss/forms";`
		});
		expect(result).toMatchObject({ ok: false, problems: [{ line: 2 }] });
		expect(await t.run((ctx) => ctx.db.query('tailwindBuilds').collect())).toEqual([]);
	});
});
