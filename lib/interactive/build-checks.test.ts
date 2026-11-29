import { createHash } from 'node:crypto';
import { describe, expect, test } from 'vite-plus/test';
import {
	bundleRecord,
	forbiddenCode,
	libraryProblems,
	lockedPackages,
	registryProblems
} from './build-checks';
import { registry, type RegistryEntry } from './registry';

describe('bundleRecord', () => {
	test('records the hex hash and the CSP source for the exact text', () => {
		const bundle = '(()=>{})();\n';
		const digest = createHash('sha256').update(bundle).digest();
		expect(bundleRecord(bundle)).toEqual({
			sha256: digest.toString('hex'),
			csp: `'sha256-${digest.toString('base64')}'`,
			bytes: 12
		});
	});

	test('one changed byte changes the hash', () => {
		expect(bundleRecord('a').sha256).not.toBe(bundleRecord('b').sha256);
	});
});

describe('forbiddenCode', () => {
	test.each([
		['eval("1")', 'eval()'],
		['x = new Function("return 1")', 'new Function'],
		['Function("return 1")()', 'Function()'],
		['import("./x.js")', 'import()'],
		['setTimeout("alert(1)", 0)', 'a string timer'],
		['setInterval(`tick()`, 10)', 'a string timer']
	])('%s is refused', (code, name) => {
		expect(forbiddenCode(code)).toContain(name);
	});

	test.each([
		'setTimeout(() => tick(), 0)',
		'a instanceof Function',
		'element.evaluate(x)',
		'const myFunction = () => 1; myFunction()'
	])('%s is allowed', (code) => {
		expect(forbiddenCode(code)).toEqual([]);
	});
});

const lock = `{
  "lockfileVersion": 1,
  "workspaces": { "": { "name": "app" } },
  "packages": {
    "embla": ["embla@8.6.0", "", {}, "sha512-AAA="],
    "other": ["other@1.0.0", "", { "dependencies": { "embla": "^7" } }, "sha512-BBB="],
    "other/embla": ["embla@7.0.0", "", {}, "sha512-CCC="],
    "@scope/pkg": ["@scope/pkg@2.1.0", "", {}, "sha512-DDD="],
  }
}`;

describe('lockedPackages', () => {
	test('reads names, versions and integrity, scoped and nested too', () => {
		const packages = lockedPackages(lock);
		expect(packages.get('embla')).toEqual({ version: '8.6.0', integrity: 'sha512-AAA=' });
		expect(packages.get('@scope/pkg')).toEqual({ version: '2.1.0', integrity: 'sha512-DDD=' });
		expect(packages.get('other/embla')?.version).toBe('7.0.0');
	});

	test('reads the real lockfile', async () => {
		const { readFile } = await import('node:fs/promises');
		const packages = lockedPackages(await readFile('bun.lock', 'utf8'));
		expect(packages.get('parse5')?.version).toMatch(/^\d+\.\d+\.\d+/);
		expect(packages.get('parse5')?.integrity).toMatch(/^sha512-/);
	});
});

function entry(library: { name: string; version: string; integrity: string }): RegistryEntry {
	return {
		name: 'carousel',
		version: '1.0.0',
		props: { type: 'object', fields: {} },
		engagement: [],
		fallback: '',
		motion: '',
		libraries: [library],
		review: { by: 'us', on: '2026-11-29', link: 'https://example.com' }
	};
}

describe('libraryProblems', () => {
	const packages = lockedPackages(lock);

	test('a pinned library that matches the lockfile passes', () => {
		const registry = [entry({ name: '@scope/pkg', version: '2.1.0', integrity: 'sha512-DDD=' })];
		expect(
			libraryProblems(registry, { dependencies: { '@scope/pkg': '2.1.0' } }, packages)
		).toEqual([]);
	});

	test('a range in package.json is refused', () => {
		const registry = [entry({ name: '@scope/pkg', version: '2.1.0', integrity: 'sha512-DDD=' })];
		expect(
			libraryProblems(registry, { dependencies: { '@scope/pkg': '^2.1.0' } }, packages)
		).toEqual(['carousel@1.0.0 uses @scope/pkg@2.1.0, but package.json asks for "^2.1.0"']);
	});

	test('another version or integrity in the lockfile is refused', () => {
		const json = { dependencies: { '@scope/pkg': '2.2.0' } };
		expect(
			libraryProblems(
				[entry({ name: '@scope/pkg', version: '2.2.0', integrity: 'sha512-DDD=' })],
				json,
				packages
			)
		).toEqual(['carousel@1.0.0 uses @scope/pkg@2.2.0, but bun.lock has 2.1.0']);
		expect(
			libraryProblems(
				[entry({ name: '@scope/pkg', version: '2.1.0', integrity: 'sha512-XXX=' })],
				{ dependencies: { '@scope/pkg': '2.1.0' } },
				packages
			)
		).toEqual(['carousel@1.0.0 uses @scope/pkg@2.1.0, whose integrity in bun.lock differs']);
	});

	test('a library missing from package.json and the lockfile is refused', () => {
		expect(
			libraryProblems(
				[entry({ name: 'missing', version: '1.0.0', integrity: 'sha512-ZZZ=' })],
				{},
				packages
			)
		).toEqual([
			"carousel@1.0.0 uses missing, which package.json doesn't list",
			"carousel@1.0.0 uses missing, which isn't in bun.lock"
		]);
	});

	test('a second, nested copy of a library is refused', () => {
		expect(
			libraryProblems(
				[entry({ name: 'embla', version: '8.6.0', integrity: 'sha512-AAA=' })],
				{ dependencies: { embla: '8.6.0' } },
				packages
			)
		).toEqual(['carousel@1.0.0 uses embla, and bun.lock has a second copy at other/embla']);
	});
});

describe('registryProblems', () => {
	const ok = entry({ name: 'embla', version: '8.6.0', integrity: 'sha512-AAA=' });

	test('the real registry follows its rules', () => {
		expect(registryProblems(registry)).toEqual([]);
	});

	test('a well-formed entry passes', () => {
		expect(registryProblems([{ ...ok, engagement: ['slide-viewed'] }])).toEqual([]);
	});

	test.each([
		[{ name: 'Carousel' }, 'Carousel@1.0.0: the name must be lowercase-kebab'],
		[{ version: '^1.0.0' }, 'carousel@^1.0.0: the version must be x.y.z'],
		[
			{ engagement: ['Slide viewed'] },
			'carousel@1.0.0: “Slide viewed” isn’t an allowed event name'
		],
		[{ engagement: ['a', 'a'] }, 'carousel@1.0.0: the event a is listed twice'],
		[
			{ props: { type: 'object', fields: { title: { type: 'text', maxLength: 1e9 } } } },
			'carousel@1.0.0: props.title: maxLength must be a whole number from 0 to 2000'
		],
		[
			{ review: { by: '', on: 'today', link: '' } },
			'carousel@1.0.0: the review needs who, when (YYYY-MM-DD) and a link'
		]
	] as const)('%o is refused', (change, problem) => {
		expect(registryProblems([{ ...ok, ...change } as RegistryEntry])).toEqual([problem]);
	});

	test('the same version may not be listed twice', () => {
		expect(registryProblems([ok, ok])).toEqual(['carousel@1.0.0 is listed twice']);
	});
});
