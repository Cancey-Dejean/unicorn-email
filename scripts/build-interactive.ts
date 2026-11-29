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
import {
	bundleRecord,
	forbiddenCode,
	libraryProblems,
	lockedPackages,
	registryProblems,
	type BundleRecord
} from '../lib/interactive/build-checks';
import { registry } from '../lib/interactive/registry';
import { bundleRuntime, runtimeEntry } from './bundle-runtime';

const check = process.argv.includes('--check');
const recordPath = 'lib/interactive/bundle.json';

const problems: string[] = [];
const code = await bundleRuntime(runtimeEntry);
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
