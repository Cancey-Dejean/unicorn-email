import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vite-plus/test';
import { internal } from './_generated/api';
import { tailwindImport } from './lib/tailwind';
import schema from './schema';
import { modules } from './test.setup';

describe('compileForPublish', () => {
	test('compiles Tailwind source once, and serves the same source from the cache', async () => {
		const t = convexTest(schema, modules);
		const source = { html: '<p class="text-fuchsia-700">Hi</p>', css: tailwindImport };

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
		const t = convexTest(schema, modules);
		const result = await t.action(internal.tailwind.compileForPublish, {
			html: '<p class="flex">x</p>',
			css: 'p { color: red }'
		});
		expect(result).toEqual({ ok: true, css: 'p { color: red }' });
		expect(await t.run((ctx) => ctx.db.query('tailwindBuilds').collect())).toEqual([]);
	});

	test('@plugin is refused with its place, and nothing is cached', async () => {
		const t = convexTest(schema, modules);
		const result = await t.action(internal.tailwind.compileForPublish, {
			html: '',
			css: `${tailwindImport}\n@plugin "@tailwindcss/forms";`
		});
		expect(result).toMatchObject({ ok: false, problems: [{ line: 2 }] });
		expect(await t.run((ctx) => ctx.db.query('tailwindBuilds').collect())).toEqual([]);
	});
});
