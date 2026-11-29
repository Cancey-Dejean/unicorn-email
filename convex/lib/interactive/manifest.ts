// An interactive promotion's props manifest (ADR-004, "What a promotion is"): the components it
// places, in the order of the `<unicorn-slot>` elements in its HTML, each with its registry name,
// version and props. Checked here when the artifact is stored, so nothing else ever is.
import type { RegistryEntry } from '../../../lib/interactive/registry';
import { validateProps, type RichTextSanitizer } from './props';

export type ManifestEntry = {
	/** The registry name, e.g. `carousel`. */
	name: string;
	/** The exact registry version, e.g. `1.2.0`. */
	version: string;
	/** The props, rebuilt from the component's schema, with rich text sanitized. */
	props: unknown;
};

/** The most components one promotion may place. */
export const maxManifestComponents = 20;
/** Largest manifest once checked, in UTF-8 bytes of its JSON. */
export const maxManifestBytes = 100_000;

export type ManifestResult =
	| { ok: true; manifest: ManifestEntry[] }
	| { ok: false; problems: string[] };

const entryKeys = ['name', 'props', 'version'];

/**
 * Checks a manifest against the registry: every component and version listed and not withdrawn,
 * every prop passing that component's schema, and one entry for each of the HTML's `slots`.
 * Returns the manifest rebuilt from what the schemas allow.
 */
export function validateManifest(
	manifest: unknown,
	{
		registry,
		slots,
		sanitizeRichText
	}: { registry: readonly RegistryEntry[]; slots: number; sanitizeRichText: RichTextSanitizer }
): ManifestResult {
	if (!Array.isArray(manifest)) return { ok: false, problems: ['The manifest must be a list'] };
	if (manifest.length === 0)
		return { ok: false, problems: ['An interactive promotion needs at least one component'] };
	if (manifest.length > maxManifestComponents)
		return {
			ok: false,
			problems: [
				`The promotion places ${manifest.length} components; the limit is ${maxManifestComponents}`
			]
		};
	const problems: string[] = [];
	if (manifest.length !== slots)
		problems.push(
			`The HTML has ${slots} <unicorn-slot> ${slots === 1 ? 'element' : 'elements'}, but the manifest lists ${manifest.length} ${manifest.length === 1 ? 'component' : 'components'}`
		);
	const checked: ManifestEntry[] = [];
	manifest.forEach((item: unknown, index) => {
		const where = `Component ${index + 1}`;
		if (
			typeof item !== 'object' ||
			item === null ||
			Object.getPrototypeOf(item) !== Object.prototype ||
			Object.keys(item).sort().join() !== entryKeys.join()
		) {
			problems.push(`${where} must have exactly a name, a version and props`);
			return;
		}
		const { name, version, props } = item as Record<string, unknown>;
		const entry = registry.find((e) => e.name === name && e.version === version);
		if (typeof name !== 'string' || typeof version !== 'string' || entry === undefined) {
			problems.push(`${where} (${String(name)}@${String(version)}) isn’t in the registry`);
			return;
		}
		if (entry.withdrawn) {
			problems.push(`${where} (${name}@${version}) was withdrawn: ${entry.withdrawn.reason}`);
			return;
		}
		const result = validateProps(entry.props, props, sanitizeRichText);
		if (!result.ok) {
			problems.push(...result.problems.map((problem) => `${where} (${name}): ${problem}`));
			return;
		}
		checked.push({ name, version, props: result.value });
	});
	if (problems.length > 0) return { ok: false, problems };
	const bytes = new TextEncoder().encode(JSON.stringify(checked)).byteLength;
	if (bytes > maxManifestBytes)
		return {
			ok: false,
			problems: [`The manifest is ${bytes} bytes; the limit is ${maxManifestBytes}`]
		};
	return { ok: true, manifest: checked };
}
