// Mounting registry components into an interactive promotion's slots (ADR-004; threat model T2
// and T3). The runtime reads exactly two things from the document: the manifest, from the one
// data element the frames server puts first in `<head>`, and where the `<unicorn-slot>` elements
// are. Nothing else in the designer's markup reaches a component.
import { validateManifest } from '../../../convex/lib/interactive/manifest';
import type { RegistryEntry } from '../registry';
import type { Environment, FrameHost } from './host';

/** What a component may do besides draw inside its own root. */
export type ComponentContext = {
	/**
	 * Reports an engagement event. Names not in the component's registry entry are dropped, so a
	 * component can only ever report what it was reviewed to report (threat model T7).
	 */
	report: (event: string) => void;
	/** Asks the app to open an absolute `https:` URL in a new tab. Anything else is dropped. */
	navigate: (url: string) => void;
	/** The reader's theme, reduced-motion preference and the frame's width, as now. */
	environment: () => Environment;
	/** Calls `listener` whenever the environment changes. */
	onEnvironment: (listener: (environment: Environment) => void) => void;
};

/**
 * A component's code. It draws only inside `root`, the shadow root of its own slot, and reads its
 * configuration only from `props`, which have passed its schema and are frozen.
 */
export type Component = {
	mount(root: ShadowRoot, props: unknown, context: ComponentContext): void;
};

/** Component code by `name@version`, one for each registry entry the bundle ships. */
export type ComponentTable = Readonly<Record<string, Component>>;

export type MountResult =
	| { state: 'mounted'; mounted: number; failed: number }
	| { state: 'refused'; reason: string };

/** The tag of a slot. Kept here rather than imported, so the runtime pulls in no sanitizer code. */
const slotTag = 'unicorn-slot';

function deepFreeze<T>(value: T): T {
	if (typeof value === 'object' && value !== null) {
		for (const inner of Object.values(value)) deepFreeze(inner);
		Object.freeze(value);
	}
	return value;
}

/**
 * Checks the manifest against the registry and the slots, then mounts each component into its
 * slot's shadow root, matched by order. If anything doesn't check out nothing is mounted at all:
 * the manifest was checked when it was stored, so a mismatch here means the document or the
 * bundle isn't what it should be. A component that throws while mounting leaves its own slot
 * empty and the others mounted.
 */
export function mountAll({
	document,
	registry,
	components,
	host
}: {
	document: Document;
	registry: readonly RegistryEntry[];
	components: ComponentTable;
	/** The frame's side of the bridge, or a stand-in in tests. */
	host: FrameHost;
}): MountResult {
	const refuse = (reason: string): MountResult => ({ state: 'refused', reason });
	const blocks = document.querySelectorAll('script[type="application/json"]');
	if (blocks.length !== 1 || blocks[0].parentNode !== document.head) {
		return refuse('The document must have exactly one manifest, in <head>');
	}
	let manifest: unknown;
	try {
		manifest = JSON.parse(blocks[0].textContent ?? '');
	} catch {
		return refuse('The manifest isn’t JSON');
	}
	const slots = Array.from(document.body.querySelectorAll(slotTag));
	const checked = validateManifest(manifest, {
		registry,
		slots: slots.length,
		// Rich text was sanitized when it was stored, and the frame's CSP runs no script in it.
		sanitizeRichText: (html) => html
	});
	if (!checked.ok) return refuse(checked.problems.join('; '));

	const placed = checked.manifest.map((item, index) => ({
		item,
		slot: slots[index],
		entry: registry.find((e) => e.name === item.name && e.version === item.version)!,
		component: Object.hasOwn(components, `${item.name}@${item.version}`)
			? components[`${item.name}@${item.version}`]
			: undefined
	}));
	const missing = placed.find((p) => p.component === undefined);
	if (missing)
		return refuse(`The bundle has no code for ${missing.item.name}@${missing.item.version}`);
	if (slots.some((slot) => slot.shadowRoot !== null)) return refuse('A slot already has a root');

	let failed = 0;
	for (const { item, slot, entry, component } of placed) {
		// Open, so tests can see inside. It isolates either way: a lookup in the document never
		// finds what is in a shadow root, and a lookup in the root never finds the designer's.
		const root = slot.attachShadow({ mode: 'open' });
		const events = new Set(entry.engagement);
		try {
			component!.mount(root, deepFreeze(item.props), {
				report: (event) => {
					if (typeof event === 'string' && events.has(event)) host.engagement(event);
				},
				navigate: (url) => host.navigate(url),
				environment: () => host.environment(),
				onEnvironment: (listener) => host.onEnvironment(listener)
			});
		} catch {
			root.replaceChildren();
			failed++;
		}
	}
	return { state: 'mounted', mounted: placed.length - failed, failed };
}
