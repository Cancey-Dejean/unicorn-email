// Builds the frames server (ADR-004, issue 75) as Vercel Build Output, into dist/frames/output.
// CI runs it with no secrets and no network, after `build-interactive.ts --check`, and the deploy
// job uploads the result to the `unicorn-email-frames` project unchanged
// (`vercel deploy --prebuilt`, from `.vercel/output`).
//
//   FRAMES_CONVEX_SITE=https://<deployment>.convex.site \
//   FRAMES_FRAME_ANCESTORS="https://unicornemail.com …" bun scripts/build-frames.ts
//
// Neither value is secret. The runtime must be the recorded bundle: the build fails otherwise.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { build, type Rolldown } from 'vite';
import { bundleRecord, type BundleRecord } from '../lib/interactive/build-checks';
import { assertInlineable } from '../lib/interactive/frames/document';
import type { FramesConfig } from '../lib/interactive/frames/handler';

const out = 'dist/frames/output';
const convexSite = process.env.FRAMES_CONVEX_SITE ?? '';
const frameAncestors = process.env.FRAMES_FRAME_ANCESTORS ?? '';
if (
	!/^https:\/\/[a-z0-9-]+\.convex\.site$/.test(convexSite) &&
	!/^http:\/\/localhost:\d+$/.test(convexSite)
) {
	throw new Error('Set FRAMES_CONVEX_SITE to the Convex site URL, e.g. https://x.convex.site');
}
if (!frameAncestors.trim()) throw new Error('Set FRAMES_FRAME_ANCESTORS to the app origins');

const runtime = await readFile('dist/interactive/runtime.js', 'utf8');
const recorded = JSON.parse(await readFile('lib/interactive/bundle.json', 'utf8')) as BundleRecord;
if (bundleRecord(runtime).sha256 !== recorded.sha256) {
	throw new Error('dist/interactive/runtime.js is not the recorded bundle. Run the check first.');
}
assertInlineable(runtime);

const config: FramesConfig = { convexSite, frameAncestors, runtime, scriptHash: recorded.csp };
const result = await build({
	configFile: false,
	envDir: false,
	logLevel: 'warn',
	resolve: { alias: { '@': process.cwd() } },
	define: { __FRAMES_CONFIG__: JSON.stringify(config) },
	ssr: { noExternal: true },
	build: {
		write: false,
		ssr: 'lib/interactive/frames/server.ts',
		minify: false,
		sourcemap: false,
		target: 'node24',
		rollupOptions: { output: { format: 'es' } }
	}
});
const outputs = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
const chunks = outputs.flatMap((output) => output.output).filter((file) => file.type === 'chunk');
if (chunks.length !== 1) throw new Error(`Expected one chunk, got ${chunks.length}`);

await rm(out, { recursive: true, force: true });
const fn = `${out}/functions/index.func`;
await mkdir(fn, { recursive: true });
await writeFile(`${fn}/index.mjs`, chunks[0].code);
await writeFile(
	`${fn}/.vc-config.json`,
	JSON.stringify(
		{ runtime: 'nodejs24.x', handler: 'index.mjs', launcherType: 'Nodejs' },
		null,
		'\t'
	)
);
// Every path goes to the one function, which answers 404 for anything but /p/….
await writeFile(
	`${out}/config.json`,
	JSON.stringify({ version: 3, routes: [{ src: '/(.*)', dest: '/index' }] }, null, '\t')
);
console.log(`✓ Frames server for ${convexSite}, framed by ${frameAncestors}`);
