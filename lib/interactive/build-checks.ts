// Checks on the interactive runtime bundle and the registry's libraries (ADR-004, "One bundle,
// built in CI"; threat model T9). Pure functions, used by `scripts/build-interactive.ts` and tested
// in `build-checks.test.ts`.
import { createHash } from 'node:crypto';
import { schemaProblems } from '../../convex/lib/interactive/props';
import type { RegistryEntry } from './registry';

/** What `lib/interactive/bundle.json` records about the built bundle. */
export type BundleRecord = {
	/** SHA-256 of the bundle's text, hex. */
	sha256: string;
	/** The CSP source that allows exactly this script inline: `'sha256-<base64>'`. */
	csp: string;
	bytes: number;
};

export function bundleRecord(bundle: string): BundleRecord {
	const digest = createHash('sha256').update(bundle, 'utf8').digest();
	return {
		sha256: digest.toString('hex'),
		csp: `'sha256-${digest.toString('base64')}'`,
		bytes: Buffer.byteLength(bundle, 'utf8')
	};
}

/** Code the bundle must never contain (ADR-004, "Rules for what may be in it"). */
const forbidden: readonly [RegExp, string][] = [
	[/\beval\s*\(/, 'eval()'],
	[/\bnew\s+Function\b/, 'new Function'],
	[/(?<![\w$.])Function\s*\(/, 'Function()'],
	[/\bimport\s*\(/, 'import()'],
	[/\bset(?:Timeout|Interval)\s*\(\s*["'`]/, 'a string timer']
];

export function forbiddenCode(bundle: string): string[] {
	return forbidden.filter(([pattern]) => pattern.test(bundle)).map(([, name]) => name);
}

/** A package as `bun.lock` records it. */
export type LockedPackage = { version: string; integrity: string | undefined };

/**
 * The packages in a `bun.lock` (text format), by name. The file is JSON with trailing commas.
 * Entries are `"name": ["name@version", "", { … }, "sha512-…"]`; nested copies of a package are
 * keyed `parent/name`, and are returned under that key.
 */
export function lockedPackages(lockText: string): Map<string, LockedPackage> {
	const lock = JSON.parse(lockText.replace(/,(\s*[}\]])/g, '$1')) as {
		packages?: Record<string, unknown[]>;
	};
	const packages = new Map<string, LockedPackage>();
	for (const [key, entry] of Object.entries(lock.packages ?? {})) {
		const [id, , , integrity] = entry;
		if (typeof id !== 'string') continue;
		const at = id.lastIndexOf('@');
		if (at <= 0) continue;
		packages.set(key, {
			version: id.slice(at + 1),
			integrity: typeof integrity === 'string' ? integrity : undefined
		});
	}
	return packages;
}

type PackageJson = {
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
};

/**
 * Every way the registry's libraries disagree with what is installed: a library missing from
 * package.json or the lockfile, a range instead of an exact version, another version, another
 * integrity hash, or a second copy nested under another package.
 */
export function libraryProblems(
	registry: readonly RegistryEntry[],
	packageJson: PackageJson,
	locked: Map<string, LockedPackage>
): string[] {
	const problems: string[] = [];
	const declared = { ...packageJson.devDependencies, ...packageJson.dependencies };
	for (const entry of registry) {
		for (const library of entry.libraries) {
			const where = `${entry.name}@${entry.version} uses ${library.name}`;
			const range = declared[library.name];
			if (range === undefined) problems.push(`${where}, which package.json doesn't list`);
			else if (range !== library.version)
				problems.push(`${where}@${library.version}, but package.json asks for "${range}"`);
			const installed = locked.get(library.name);
			if (installed === undefined) {
				problems.push(`${where}, which isn't in bun.lock`);
				continue;
			}
			if (installed.version !== library.version)
				problems.push(`${where}@${library.version}, but bun.lock has ${installed.version}`);
			else if (installed.integrity !== library.integrity)
				problems.push(`${where}@${library.version}, whose integrity in bun.lock differs`);
			for (const key of locked.keys()) {
				if (key.endsWith(`/${library.name}`))
					problems.push(`${where}, and bun.lock has a second copy at ${key}`);
			}
		}
	}
	return problems;
}

const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const componentName = /^[a-z][a-z0-9-]{0,39}$/;
const eventName = /^[a-z][a-z0-9-]{0,39}$/;

/**
 * Every way the registry's entries break its rules (ADR-004, "The component registry"): a name
 * or version that isn't plain, the same version listed twice, an engagement event that isn't a
 * fixed lowercase name, a prop without bounds (threat model T8), or a review with a field missing.
 */
export function registryProblems(registry: readonly RegistryEntry[]): string[] {
	const problems: string[] = [];
	const seen = new Set<string>();
	for (const entry of registry) {
		const id = `${entry.name}@${entry.version}`;
		if (!componentName.test(entry.name)) problems.push(`${id}: the name must be lowercase-kebab`);
		if (!semver.test(entry.version)) problems.push(`${id}: the version must be x.y.z`);
		if (seen.has(id)) problems.push(`${id} is listed twice`);
		seen.add(id);
		const events = new Set<string>();
		for (const event of entry.engagement) {
			if (!eventName.test(event)) problems.push(`${id}: “${event}” isn’t an allowed event name`);
			if (events.has(event)) problems.push(`${id}: the event ${event} is listed twice`);
			events.add(event);
		}
		problems.push(...schemaProblems(entry.props).map((problem) => `${id}: ${problem}`));
		if (!entry.review.by || !/^\d{4}-\d{2}-\d{2}$/.test(entry.review.on) || !entry.review.link)
			problems.push(`${id}: the review needs who, when (YYYY-MM-DD) and a link`);
	}
	return problems;
}
