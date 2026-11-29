// A registry for tests only, used where the real one has no components yet: by the Convex tests,
// which mock `./registry` with it, and by the runtime's browser tests, whose test bundle mounts
// the fixture components in `runtime/fixtures.ts`. Never imported by anything that ships.
import type { RegistryEntry } from './registry';

const base = {
	fallback: '',
	motion: '',
	libraries: [],
	review: { by: 'tests', on: '2026-11-29', link: 'https://example.com' }
} satisfies Partial<RegistryEntry>;

export const fixtureRegistry: RegistryEntry[] = [
	{
		...base,
		name: 'countdown',
		version: '1.0.0',
		engagement: ['opened'],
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
		name: 'countdown',
		version: '0.9.0',
		engagement: [],
		props: { type: 'object', fields: {} },
		withdrawn: { on: '2026-11-29', reason: 'loops on a past date' }
	},
	{
		...base,
		name: 'broken',
		version: '1.0.0',
		engagement: [],
		props: { type: 'object', fields: {} }
	}
];
