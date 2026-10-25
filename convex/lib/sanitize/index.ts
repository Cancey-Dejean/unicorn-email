// The promotion sanitizer (issue 44). Pure functions on parse5 and css-tree, neither of which
// needs Node, so the same code runs in the Convex mutation that stores render artifacts and in
// the studio's live preview.
import { maxArtifactBytes, maxSourceLength } from '../templateLimits';
import { sanitizeStylesheet } from './css';
import { sanitizeFragment } from './html';
import type { Removal } from './removal';

export type { Removal } from './removal';

export type SanitizeResult =
	| { ok: true; html: string; css: string; removed: Removal[] }
	| { ok: false; reason: string };

/** Sanitizes a promotion's HTML and CSS against the policy in `./policy`. */
export function sanitizePromotion({ html, css }: { html: string; css: string }): SanitizeResult {
	// Refused before parsing, so oversized input costs nothing.
	for (const [name, source] of [
		['HTML', html],
		['CSS', css]
	] as const) {
		if (source.length > maxSourceLength) {
			return {
				ok: false,
				reason: `The ${name} is ${source.length.toLocaleString('en-US')} characters; the limit is ${maxSourceLength.toLocaleString('en-US')}.`
			};
		}
	}
	const markup = sanitizeFragment(html);
	const styles = sanitizeStylesheet(css);
	const encoder = new TextEncoder();
	const bytes = encoder.encode(markup.html).byteLength + encoder.encode(styles.css).byteLength;
	if (bytes > maxArtifactBytes) {
		return {
			ok: false,
			reason: `The promotion is ${bytes.toLocaleString('en-US')} bytes once sanitized; the limit is ${maxArtifactBytes.toLocaleString('en-US')}.`
		};
	}
	return {
		ok: true,
		html: markup.html,
		css: styles.css,
		removed: [...markup.removed, ...styles.removed]
	};
}
