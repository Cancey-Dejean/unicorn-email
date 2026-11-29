// Builds the interactive runtime (ADR-004, "One bundle, built in CI"; threat model T9).
//
//   bun scripts/build-interactive.ts           build, write dist/interactive/runtime.js and
//                                              record its hash in lib/interactive/bundle.json
//   bun scripts/build-interactive.ts --check   build and fail if anything differs from the record
//
// CI runs `--check` with no secrets and no network. It fails if the bundle's hash isn't the one
// recorded, if a registry library's version or integrity in bun.lock differs from its entry, or if
// the bundle contains code the registry rules forbid, or if a registry entry breaks its rules. Changing a component means running the
// build locally and committing the new record with it, so the hash change is reviewed.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build, type Rolldown } from 'vite';
import {
	bundleRecord,
	forbiddenCode,
	libraryProblems,
	lockedPackages,
	registryProblems,
	type BundleRecord
} from '../lib/interactive/build-checks';
import { registry } from '../lib/interactive/registry';

const check = process.argv.includes('--check');
const recordPath = 'lib/interactive/bundle.json';

async function bundle(): Promise<string> {
	const result = await build({
		configFile: false,
		// The bundle may hold nothing from the environment, so no .env file is read.
		envDir: false,
		logLevel: 'warn',
		build: {
			write: false,
			minify: true,
			sourcemap: false,
			target: 'es2022',
			lib: { entry: 'lib/interactive/runtime/index.ts', formats: ['iife'], name: 'unicorn' }
		}
	});
	const outputs = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
	const chunks = outputs.flatMap((output) => output.output).filter((file) => file.type === 'chunk');
	if (chunks.length !== 1) throw new Error(`Expected one chunk, got ${chunks.length}`);
	return chunks[0].code;
}

const problems: string[] = [];
const code = await bundle();
const built = bundleRecord(code);

for (const name of forbiddenCode(code)) problems.push(`The bundle contains ${name}`);
problems.push(...registryProblems(registry));
problems.push(
	...libraryProblems(
		registry,
		JSON.parse(await readFile('package.json', 'utf8')),
		lockedPackages(await readFile('bun.lock', 'utf8'))
	)
);

if (check) {
	const recorded = JSON.parse(await readFile(recordPath, 'utf8')) as BundleRecord;
	if (recorded.sha256 !== built.sha256)
		problems.push(
			`The bundle's SHA-256 is ${built.sha256}, but ${recordPath} records ${recorded.sha256}. ` +
				'Run `vp run interactive:build` and commit the record with the change.'
		);
}

if (problems.length > 0) {
	for (const problem of problems) console.error(`✗ ${problem}`);
	process.exit(1);
}

await mkdir('dist/interactive', { recursive: true });
await writeFile('dist/interactive/runtime.js', code);
if (!check) await writeFile(recordPath, `${JSON.stringify(built, null, '\t')}\n`);
console.log(`✓ Interactive runtime: ${built.bytes} bytes, sha256 ${built.sha256}`);
