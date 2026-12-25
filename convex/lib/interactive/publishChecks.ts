// The prepublish checks for an interactive draft (ADR-004, issue 77), as pure functions so the
// studio's Publish panel shows exactly what publishing runs again on the server.
//
// An interactive draft is checked three ways, design 29's three rows:
//   - Components: the components panel's problems (`findProblems`), then what publishing would
//     store (`prepareInteractive`), so nothing the server would refuse gets past the panel;
//   - Static version: required, and its HTML checked like any promotion's;
//   - HTML and CSS: the usual checks on the interactive HTML, with its slots kept.
import { findProblems, slotCount, type InteractiveDraft } from '../../../lib/interactive/studio';
import type { RegistryEntry } from '../../../lib/interactive/registry';
import { prepublishChecks, type Check } from '../checks';
import type { TailwindProblem } from '../tailwind';
import { prepareInteractive } from './prepare';

/** The static version's checks that are about its own HTML; the CSS is checked once, with the rest. */
const staticHtmlChecks = new Set<Check['id']>(['markup', 'links', 'images', 'assets', 'alt']);

type Inputs = {
	html: string;
	css: string;
	compiledCss: string | null;
	tailwindProblems: TailwindProblem[];
	assets: { origin: string; ids: ReadonlySet<string> };
	interactive: InteractiveDraft;
	registry: readonly RegistryEntry[];
	now?: number;
};

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** The Components row: the components and their slots, as publishing will store them. */
export function componentsCheck({
	html,
	css,
	compiledCss,
	assets,
	interactive,
	registry,
	now
}: Inputs): Check {
	const problems = findProblems({ html, interactive, assets }, registry, now).filter(
		(p) => p.where !== 'Static version'
	);
	const blocking = problems.filter((p) => p.level === 'blocking');
	if (blocking.length > 0) {
		return {
			id: 'components',
			level: 'blocking',
			title:
				blocking.length === 1
					? blocking[0].title
					: `${plural(blocking.length, 'problem', 'problems')} with the components`,
			detail: `${blocking[0].where}: ${blocking[0].detail}`,
			places: []
		};
	}
	// What the server stores, with rich text sanitized; anything it refuses blocks here too.
	const prepared = prepareInteractive(
		{ html, css: compiledCss ?? css, manifest: interactive.manifest },
		registry
	);
	if (!prepared.ok) {
		return {
			id: 'components',
			level: 'blocking',
			title: 'The components can’t be stored',
			detail: prepared.code === 'TOO_LARGE' ? prepared.message : prepared.problems.join('; '),
			places: []
		};
	}
	const placed = interactive.manifest.length;
	const summary = `${plural(placed, 'component', 'components')} placed, ${plural(slotCount(html), 'slot', 'slots')}, every prop passes`;
	const warnings = problems.filter((p) => p.level === 'warning');
	return warnings.length > 0
		? {
				id: 'components',
				level: 'warning',
				title: warnings[0].title,
				detail: `${warnings[0].where}: ${warnings[0].detail}`,
				places: []
			}
		: { id: 'components', level: 'pass', title: summary, detail: summary, places: [] };
}

/**
 * The Static version row: required, and its HTML checked like any promotion's. Its places are in
 * the static version, so the panel's Go to opens that file.
 */
export function staticVersionCheck(inputs: Inputs): Check {
	const { interactive } = inputs;
	const fallback = interactive.fallbackHtml;
	if (fallback.trim() === '') {
		return {
			id: 'static-version',
			level: 'blocking',
			title: 'Write a static version',
			detail:
				'Readers see it when script is off, when interactive promotions are switched off, or when a component is withdrawn.',
			places: []
		};
	}
	const checks = prepublishChecks({ ...inputs, html: fallback }).filter((c) =>
		staticHtmlChecks.has(c.id)
	);
	const worst =
		checks.find((c) => c.level === 'blocking') ?? checks.find((c) => c.level === 'warning');
	const slotted = findProblems(
		{ html: inputs.html, interactive, assets: inputs.assets },
		inputs.registry,
		inputs.now
	).find((p) => p.id === 'static-slots');
	if (worst) {
		return {
			id: 'static-version',
			level: worst.level,
			title: `Static version: ${worst.title.charAt(0).toLowerCase()}${worst.title.slice(1)}`,
			detail: worst.detail,
			places: worst.places
		};
	}
	if (slotted) {
		return {
			id: 'static-version',
			level: 'warning',
			title: slotted.title,
			detail: slotted.detail,
			places: []
		};
	}
	return { id: 'static-version', level: 'pass', title: 'Written', detail: 'Written', places: [] };
}

/**
 * Every check for an interactive draft: the usual checks on its interactive HTML with slots kept
 * (HTML and CSS), then Components and Static version.
 */
export function interactivePrepublishChecks(inputs: Inputs): Check[] {
	return [
		...prepublishChecks({ ...inputs, slots: true }),
		componentsCheck(inputs),
		staticVersionCheck(inputs)
	];
}

/**
 * The HTML the CSS is compiled against for an interactive draft: both versions, so a class used
 * only in the static version is kept.
 */
export function compileHtml(html: string, interactive: InteractiveDraft | undefined | null) {
	return interactive ? `${html}\n${interactive.fallbackHtml}` : html;
}
