import { describe, expect, test } from 'vite-plus/test';
import { sources } from '../../designs/mock/promotions/sources.generated';
import { prepublishChecks, type Check } from './checks';
import { compileTailwind, tailwindImport } from './tailwind';

const origin = 'https://site.example';
const assets = { origin, ids: new Set(['kept1']) };

function run(html: string, css = '', extra: Partial<Parameters<typeof prepublishChecks>[0]> = {}) {
	return prepublishChecks({ html, css, compiledCss: null, tailwindProblems: [], assets, ...extra });
}
const find = (checks: Check[], id: Check['id']) => checks.find((c) => c.id === id)!;
/** The text each place selects. */
const selected = (check: Check, source: { html: string; css: string }) =>
	check.places.map((p) => source[p.language].slice(p.from!, p.to!));

describe('prepublish checks', () => {
	test('the reviewed promotions pass everything', async () => {
		for (const source of Object.values(sources)) {
			const checks = run(source.html, source.css);
			expect(checks.filter((c) => c.level !== 'pass')).toEqual([]);
		}
	});

	test('scripts, handlers and embeds block, each at its place', () => {
		const html =
			'<p>Hi</p>\n<script>alert(1)</script>\n<img src="https://cdn.example/a.png" alt="" onerror="x()">\n<iframe src="https://e.example"></iframe>';
		const markup = find(run(html), 'markup');
		expect(markup.level).toBe('blocking');
		expect(markup.places.map((p) => [p.line, p.what])).toEqual([
			[2, '<script>'],
			[3, 'onerror on <img>'],
			[4, '<iframe>']
		]);
		expect(selected(markup, { html, css: '' })).toEqual([
			'<script>alert(1)</script>',
			'onerror="x()"',
			'<iframe src="https://e.example"></iframe>'
		]);
	});

	test('links must use https; a link with no address is worth fixing', () => {
		const html = '<a href="http://shop.example">Shop</a>\n<a href="/sale">Sale</a>';
		const links = find(run(html), 'links');
		expect(links).toMatchObject({ level: 'blocking', title: '2 links don’t use https' });
		expect(selected(links, { html, css: '' })).toEqual([
			'href="http://shop.example"',
			'href="/sale"'
		]);

		expect(find(run('<a>Shop</a>'), 'links')).toMatchObject({
			level: 'warning',
			places: [{ line: 1, what: '<a> without href' }]
		});
		expect(find(run('<a href="https://shop.example">Shop</a>'), 'links').level).toBe('pass');
	});

	test('images must load safely', () => {
		const html = '<img src="http://cdn.example/a.png" alt="A">';
		expect(find(run(html), 'images')).toMatchObject({
			level: 'blocking',
			places: [{ language: 'html', line: 1, what: 'src on <img>' }]
		});
	});

	test('images on other sites block, wherever they are used', () => {
		const ours = 'https://site.example/assets/abc';
		const images = (html: string, css = '') => find(run(html, css), 'images');
		expect(images(`<img src="https://cdn.example/a.png" alt="A">`)).toMatchObject({
			level: 'blocking',
			places: [{ language: 'html', line: 1, what: 'an image on another site' }]
		});
		expect(images('<img srcset="https://cdn.example/a.png 2x" alt="A">').level).toBe('blocking');
		expect(images('<p style="background:url(https://cdn.example/a.png)">x</p>').level).toBe(
			'blocking'
		);
		expect(
			images('<p>x</p>', 'p {\n background: url("https://cdn.example/a.png");\n}')
		).toMatchObject({ level: 'blocking', places: [{ language: 'css', line: 2 }] });
		// A link to another site isn't an image, and a data: image loads nothing.
		expect(images('<a href="https://shop.example">Shop</a>').level).toBe('pass');
		expect(images('<img src="data:image/png;base64,AA==" alt="A">').level).toBe('pass');
		expect(images(`<img src="${ours}" alt="A">`, `p { background: url(${ours}) }`).level).toBe(
			'pass'
		);
	});

	test('remote stylesheets and fonts block, in the CSS', () => {
		const css = 'p { color: red }\n@import url("https://fonts.example/x.css");';
		const styles = find(run('<p>Hi</p>', css), 'styles');
		expect(styles).toMatchObject({ level: 'blocking', places: [{ language: 'css', line: 2 }] });
		expect(selected(styles, { html: '', css })).toEqual([
			'@import url("https://fonts.example/x.css");'
		]);
	});

	test('Tailwind’s own import isn’t a remote stylesheet; its problems block', async () => {
		const html = '<p class="text-fuchsia-700">Hi</p>';
		const compiled = await compileTailwind({ html, css: tailwindImport });
		if (!compiled.ok) throw new Error('compile failed');
		const fine = run(html, tailwindImport, { compiledCss: compiled.css });
		expect(find(fine, 'styles').level).toBe('pass');
		expect(find(fine, 'tailwind').level).toBe('pass');

		const css = `${tailwindImport}\n@plugin "x";`;
		const broken = await compileTailwind({ html, css });
		if (broken.ok) throw new Error('should not compile');
		expect(find(run(html, css, { tailwindProblems: broken.problems }), 'tailwind')).toMatchObject({
			level: 'blocking',
			places: [{ language: 'css', line: 2 }]
		});
		// Without Tailwind there's no Tailwind check.
		expect(run(html, 'p{}').some((c) => c.id === 'tailwind')).toBe(false);
	});

	test('an uploaded image that no longer exists blocks', () => {
		const html = `<img src="${origin}/assets/kept1" alt="Kept">\n<img src="${origin}/assets/gone2" alt="Gone">`;
		const css = `.hero { background: url(${origin}/assets/gone3) }`;
		const missing = find(run(html, css), 'assets');
		expect(missing.level).toBe('blocking');
		expect(missing.places.map((p) => [p.language, p.line])).toEqual([
			['html', 2],
			['css', 1]
		]);
		expect(selected(missing, { html, css })).toEqual([
			`${origin}/assets/gone2`,
			`${origin}/assets/gone3`
		]);
		expect(find(run(`<img src="${origin}/assets/kept1" alt="">`), 'assets').level).toBe('pass');
	});

	test('missing alt text is worth fixing; alt="" is fine', () => {
		const html =
			'<img src="https://cdn.example/a.png">\n<img src="https://cdn.example/b.png" alt="">';
		expect(find(run(html), 'alt')).toMatchObject({
			level: 'warning',
			places: [{ line: 1, what: '<img> without alt' }]
		});
	});

	test('size: large is worth fixing, too large blocks', () => {
		const big = `<p>${'a'.repeat(160_000)}</p>`;
		expect(find(run(big), 'size').level).toBe('warning');
		const huge = `<p>${'&'.repeat(150_000)}</p>`;
		expect(find(run(huge), 'size')).toMatchObject({ level: 'blocking', title: 'Too large' });
	});
});
