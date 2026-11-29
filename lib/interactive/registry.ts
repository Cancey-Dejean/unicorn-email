// The approved component registry (ADR-004, "The component registry"). Every component an
// interactive promotion may use is an entry here, one per version, written and reviewed by us.
// Designers choose entries and give them props; they never write code.
//
// It is empty until the first components (issue 76). The build (`scripts/build-interactive.ts`)
// compiles the runtime with what is listed here, and CI checks every library against the lockfile.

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

export const registry: readonly RegistryEntry[] = [];
