// The props manifest (ADR-004, "What a promotion is"), checked against a fixture registry, so the
// tests don't change as real components are added or withdrawn.
import { describe, expect, test } from 'vite-plus/test';
import type { RegistryEntry } from '../../../lib/interactive/registry';
import { sanitizeFragment } from '../sanitize/html';
import { maxManifestComponents, validateManifest } from './manifest';

const base = {
	engagement: ['opened'],
	fallback: '',
	motion: '',
	libraries: [],
	review: { by: 'us', on: '2026-11-29', link: 'https://example.com' }
} satisfies Partial<RegistryEntry>;

const fixtureRegistry: RegistryEntry[] = [
	{
		...base,
		name: 'sample',
		version: '1.0.0',
		props: {
			type: 'object',
			fields: {
				label: { type: 'text', maxLength: 40 },
				note: { type: 'richText', maxLength: 200 }
			},
			optional: ['note']
		}
	},
	{
		...base,
		name: 'sample',
		version: '0.9.0',
		props: { type: 'object', fields: {} },
		withdrawn: { on: '2026-11-29', reason: 'loops on a past date' }
	}
];

const options = (slots: number) => ({
	registry: fixtureRegistry,
	slots,
	sanitizeRichText: (html: string) => sanitizeFragment(html).html
});
const sample = { name: 'sample', version: '1.0.0', props: { label: 'Sale ends' } };
const problems = (manifest: unknown, slots = 1) => {
	const result = validateManifest(manifest, options(slots));
	return result.ok ? [] : result.problems;
};

describe('validateManifest', () => {
	test('one listed component per slot passes, with its props rebuilt and sanitized', () => {
		expect(
			validateManifest(
				[sample, { ...sample, props: { label: 'B', note: '<b onclick="x()">Hi</b>' } }],
				options(2)
			)
		).toEqual({
			ok: true,
			manifest: [sample, { ...sample, props: { label: 'B', note: '<b>Hi</b>' } }]
		});
	});

	test('the slot count must match', () => {
		expect(problems([sample], 2)).toEqual([
			'The HTML has 2 <unicorn-slot> elements, but the manifest lists 1 component'
		]);
		expect(problems([sample, sample], 1)).toEqual([
			'The HTML has 1 <unicorn-slot> element, but the manifest lists 2 components'
		]);
	});

	test('a manifest needs at least one component and at most the limit', () => {
		expect(problems([], 0)).toEqual(['An interactive promotion needs at least one component']);
		const many = Array(maxManifestComponents + 1).fill(sample);
		expect(problems(many, many.length)).toEqual([
			`The promotion places ${many.length} components; the limit is ${maxManifestComponents}`
		]);
		expect(problems({ 0: sample })).toEqual(['The manifest must be a list']);
	});

	test('a component must be in the registry at that exact version', () => {
		expect(problems([{ ...sample, name: 'carousel' }])).toEqual([
			'Component 1 (carousel@1.0.0) isn’t in the registry'
		]);
		expect(problems([{ ...sample, version: '^1.0.0' }])).toEqual([
			'Component 1 (sample@^1.0.0) isn’t in the registry'
		]);
		expect(problems([{ ...sample, name: 'toString', version: 1 }])).toEqual([
			'Component 1 (toString@1) isn’t in the registry'
		]);
	});

	test('a withdrawn version is refused', () => {
		expect(problems([{ name: 'sample', version: '0.9.0', props: {} }])).toEqual([
			'Component 1 (sample@0.9.0) was withdrawn: loops on a past date'
		]);
	});

	test('each entry has exactly a name, a version and props', () => {
		expect(problems([{ ...sample, html: '<script>' }])).toEqual([
			'Component 1 must have exactly a name, a version and props'
		]);
		expect(problems(['sample@1.0.0'])).toEqual([
			'Component 1 must have exactly a name, a version and props'
		]);
	});

	test('props must pass the component’s schema, and every problem is listed', () => {
		expect(
			problems(
				[
					{ ...sample, props: { label: 'x'.repeat(41) } },
					{ ...sample, props: { label: 'ok', extra: 1 } }
				],
				2
			)
		).toEqual([
			'Component 1 (sample): props.label is 41 characters; the limit is 40',
			'Component 2 (sample): props.extra isn’t a field'
		]);
	});
});
