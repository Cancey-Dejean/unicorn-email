// The approved component registry (ADR-004, "The component registry"). Every component an
// interactive promotion may use is an entry here, one per version, written and reviewed by us.
// Designers choose entries and give them props; they never write code.
//
// Each entry needs its code in `runtime/components.ts` too. The build (`scripts/build-interactive.ts`)
// compiles the runtime with what is listed here, and CI checks every library against the lockfile.
//
// This file holds only data, no component code, because Convex imports it too: `storeArtifact`
// checks each promotion's manifest against it (`convex/lib/interactive/manifest.ts`).
import type { ObjectSchema } from '../../convex/lib/interactive/props';

/** A third-party package a component uses, pinned at the version that was reviewed. */
export type RegistryLibrary = {
	/** The package name, as in package.json. */
	name: string;
	/** The exact version reviewed. package.json must pin it exactly, with no range. */
	version: string;
	/** The lockfile's integrity hash for that version, e.g. `sha512-…`. */
	integrity: string;
};

export type RegistryReview = {
	/** Who reviewed this version's code and its libraries. */
	by: string;
	/** When, as `YYYY-MM-DD`. */
	on: string;
	/** A link to the review, usually its pull request. */
	link: string;
};

export type RegistryEntry = {
	/** Stable identifier, e.g. `carousel`. A manifest pins it with the version. */
	name: string;
	/** Semantic version, e.g. `1.2.0`. */
	version: string;
	/**
	 * The component's props, every one bounded (threat model T8). A manifest's props must pass it,
	 * and they are all the component ever reads.
	 */
	props: ObjectSchema;
	/** The fixed list of event names the component may report, e.g. `slide-viewed`. */
	engagement: readonly string[];
	/** How the component looks with no script, for the designer's guidance. */
	fallback: string;
	/** What changes under `prefers-reduced-motion`. */
	motion: string;
	libraries: readonly RegistryLibrary[];
	review: RegistryReview;
	/** Set to stop the component rendering anywhere; its promotions show their static fallback. */
	withdrawn?: { on: string; reason: string };
};

export const registry: readonly RegistryEntry[] = [
	{
		// Design 26, option 1 (docs/design/references.md). Code: runtime/countdown.ts.
		name: 'countdown',
		version: '1.0.0',
		props: {
			type: 'object',
			fields: {
				/** When it ends, with its offset from UTC. */
				endsAt: { type: 'datetime' },
				/** Above the tiles, e.g. "Sale ends in". */
				label: { type: 'text', maxLength: 40, minLength: 1 },
				/** Replaces the tiles once it ends. */
				endedText: { type: 'text', maxLength: 120, minLength: 1 },
				/** The smallest unit shown: seconds (the default) or minutes, for a calmer clock. */
				units: { type: 'enum', values: ['seconds', 'minutes'] },
				/** The labels under the tiles, for a promotion not in English. */
				unitLabels: {
					type: 'object',
					fields: {
						days: { type: 'text', maxLength: 16, minLength: 1 },
						hours: { type: 'text', maxLength: 16, minLength: 1 },
						minutes: { type: 'text', maxLength: 16, minLength: 1 },
						seconds: { type: 'text', maxLength: 16, minLength: 1 }
					}
				}
			},
			optional: ['units', 'unitLabels']
		},
		engagement: ['ended'],
		fallback:
			'Nothing: the slot stays empty. Put the end date in the static version, e.g. "Ends Sunday 30 November at midnight".',
		motion:
			'Each new number slides in; with reduced motion it changes in place. Nothing else moves.',
		libraries: [],
		// TODO(owner): replace with who reviewed this code, when, and the pull request, before merge.
		review: {
			by: 'PENDING: owner review',
			on: '2026-11-29',
			link: 'https://github.com/Cancey-Dejean/unicorn-email/issues/76'
		}
	}
];
