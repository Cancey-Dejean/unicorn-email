// What `storeInteractiveArtifact` stores for an interactive promotion (ADR-004), as a pure
// function: the designer's HTML and CSS sanitized with slots kept, and the manifest checked
// against the registry with rich-text props sanitized. The mutation stores the result; the
// malicious-component browser tests (issue 76) serve exactly what it would store.
import type { RegistryEntry } from '../../../lib/interactive/registry';
import { sanitizePromotion } from '../sanitize';
import { sanitizeFragment } from '../sanitize/html';
import { validateManifest, type ManifestEntry } from './manifest';

export type PreparedInteractive =
	| { ok: true; html: string; css: string; manifest: ManifestEntry[] }
	| { ok: false; code: 'TOO_LARGE'; message: string }
	| { ok: false; code: 'INVALID_MANIFEST'; problems: string[] };

export function prepareInteractive(
	{ html, css, manifest }: { html: string; css: string; manifest: unknown },
	registry: readonly RegistryEntry[]
): PreparedInteractive {
	const sanitized = sanitizePromotion({ html, css }, { slots: true });
	if (!sanitized.ok) return { ok: false, code: 'TOO_LARGE', message: sanitized.reason };
	const checked = validateManifest(manifest, {
		registry,
		slots: sanitized.slots,
		sanitizeRichText: (fragment) => sanitizeFragment(fragment).html
	});
	if (!checked.ok) return { ok: false, code: 'INVALID_MANIFEST', problems: checked.problems };
	return { ok: true, html: sanitized.html, css: sanitized.css, manifest: checked.manifest };
}
