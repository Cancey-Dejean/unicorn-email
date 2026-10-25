import { describe, expect, test } from 'vite-plus/test';
import installed from 'tailwindcss/package.json';
import project from '../../../package.json';
import { sources } from '../../../designs/mock/promotions/sources.generated';
import {
	candidatesOf,
	compileTailwind,
	setTailwind,
	tailwindImport,
	tailwindPreset,
	tailwindProblems,
	usesTailwind
} from './index';

async function compiled(html: string, css = tailwindImport) {
	const result = await compileTailwind({ html, css });
	if (!result.ok) throw new Error(result.problems.map((p) => p.message).join('\n'));
	return result.css;
}

describe('the preset', () => {
	test('is pinned: the generated preset, the installed package and package.json agree', () => {
		expect(project.devDependencies.tailwindcss).toBe(installed.version);
		// If this fails after changing the version, run `vp run tailwind:preset`.
		expect(tailwindPreset.version).toBe(installed.version);
	});

	test('compiles the reviewed promotions exactly as their checked-in CSS', async () => {
		for (const name of ['autumn-table', 'seconds-sale', 'stride-4'] as const) {
			expect(await compiled(sources[name].html)).toBe(sources[name].css);
		}
	});
});

describe('compiling', () => {
	test('utilities the app’s own build never uses are generated', async () => {
		const css = await compiled(
			'<p class="text-fuchsia-700 bg-[#123456] md:tracking-[0.42em] [mask-type:luminance]">Hi</p>'
		);
		expect(css).toContain('.text-fuchsia-700');
		expect(css).toContain('.bg-\\[\\#123456\\]');
		expect(css).toContain('@media (width >= 48rem)');
		expect(css).toContain('mask-type: luminance');
	});

	test('@theme, @apply and @utility work', async () => {
		const css = await compiled(
			'<a class="btn bg-brand content-auto">x</a>',
			`${tailwindImport}
@theme { --color-brand: #b45309; }
@utility content-auto { content-visibility: auto; }
.btn { @apply rounded-full px-4; }`
		);
		expect(css).toContain('.bg-brand');
		expect(css).toContain('--color-brand: #b45309');
		expect(css).toContain('content-visibility: auto');
		expect(css).toMatch(/\.btn \{[^}]*border-radius/);
	});

	test('CSS without the import is left as it is', async () => {
		expect(
			await compileTailwind({ html: '<p class="flex">x</p>', css: 'p { color: red }' })
		).toEqual({
			ok: true,
			css: 'p { color: red }'
		});
	});

	test('class names come from class attributes only, however they are quoted', () => {
		expect(
			candidatesOf(`<p class='a b'>flex</p><div class=c><span class="  d  a ">grid</span></div>`)
		).toEqual(['a', 'b', 'c', 'd']);
	});
});

describe('problems', () => {
	test('@plugin and @config are refused, at their line', async () => {
		const css = `${tailwindImport}\n@plugin "@tailwindcss/typography";\n@config "./tailwind.config.js";`;
		const result = await compileTailwind({ html: '', css });
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.problems.map((p) => [p.line, p.message.split(':')[0]])).toEqual([
			[2, 'Tailwind plugins aren’t available here'],
			[3, 'Config files aren’t available here']
		]);
		const [plugin] = result.problems;
		expect(css.slice(plugin!.from!, plugin!.to!)).toBe('@plugin "@tailwindcss/typography";');
	});

	test.each([
		['@import "tailwindcss/theme.css";', 'Only @import "tailwindcss"; is allowed'],
		['@import url("https://evil.example/x.css");', 'Only @import "tailwindcss"; is allowed'],
		['@source "../components";', 'Remove @source'],
		['@reference "../app.css";', 'Remove @reference'],
		['@tailwind base;', '@tailwind is from Tailwind v3']
	])('%s is refused', (directive, message) => {
		const [problem] = tailwindProblems(`${tailwindImport}\n${directive}`);
		expect(problem?.message).toContain(message);
		expect(problem?.line).toBe(2);
	});

	test('a compile error says what is wrong and where', async () => {
		const css = `${tailwindImport}\n\n.btn {\n  @apply bg-brand;\n}`;
		const result = await compileTailwind({ html: '<a class="btn">x</a>', css });
		expect(result).toMatchObject({
			ok: false,
			problems: [
				{
					line: 4,
					message:
						'Cannot apply unknown utility class `bg-brand`. Check the spelling, or define it with @theme or @utility.'
				}
			]
		});
	});
});

describe('Use Tailwind CSS', () => {
	test('turning it on adds the import at the top, once', () => {
		const on = setTailwind('p { color: red }', true);
		expect(on).toBe(`${tailwindImport}\n\np { color: red }`);
		expect(usesTailwind(on)).toBe(true);
		expect(setTailwind(on, true)).toBe(on);
	});

	test('turning it off removes the import and leaves the rest', () => {
		expect(setTailwind(`${tailwindImport}\n\np { color: red }`, false)).toBe('p { color: red }');
		expect(setTailwind(`@import 'tailwindcss';\np{}`, false)).toBe('p{}');
		expect(usesTailwind('/* @import "tailwindcss"; */ p {}')).toBe(false);
	});
});
