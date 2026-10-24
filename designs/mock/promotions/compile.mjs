// Compiles the Tailwind sample promotions to plain CSS, the way the publish pipeline will in
// Phase 4. A promotion without a sibling .css file is treated as Tailwind-authored: its class
// names are collected and compiled to `<name>.compiled.css`. Run with `vp run compile:promotions`
// after editing a Tailwind sample.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'tailwindcss';

const dir = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

// A compiler accumulates every class it has seen, so each promotion gets its own.
const createCompiler = () =>
	compile('@import "tailwindcss";', {
		base: dir,
		loadStylesheet: async (id, base) => {
			const file = require.resolve(id === 'tailwindcss' ? 'tailwindcss/index.css' : id, {
				paths: [base]
			});
			return { path: file, base: path.dirname(file), content: await readFile(file, 'utf8') };
		}
	});

const files = await readdir(dir);
for (const file of files.filter((f) => f.endsWith('.html'))) {
	const name = path.basename(file, '.html');
	if (files.includes(`${name}.css`)) continue;

	const html = await readFile(path.join(dir, file), 'utf8');
	const candidates = [...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/));
	const css = (await createCompiler()).build([...new Set(candidates)].filter(Boolean));
	await writeFile(path.join(dir, `${name}.compiled.css`), css);
	console.log(`${name}: ${candidates.length} classes → ${(css.length / 1024).toFixed(1)} kB`);
}
