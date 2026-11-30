// The document an interactive promotion is shown in, and the headers it is served with, by the
// frames server on the third origin (ADR-004, "The third origin" and "The frame").
import { assetPath } from '@/convex/lib/assets';
import { frameAncestorsDirective } from '@/convex/lib/contentOrigin';
import type { PromotionSource } from '@/convex/lib/promotionDocument';

export { interactiveFrameSandbox } from '../sandbox';
import { interactiveFrameSandbox } from '../sandbox';

/**
 * The CSP for an interactive document. `scriptHash` is the runtime bundle's CSP source
 * (`'sha256-…'`, from `lib/interactive/bundle.json`): the only script that may run. Nothing in the
 * frame may connect anywhere, submit a form or change the base URL.
 */
export function interactiveContentSecurityPolicy({
	assetOrigin,
	frameAncestors,
	scriptHash
}: {
	assetOrigin: string;
	frameAncestors: string;
	scriptHash: string;
}) {
	return [
		"default-src 'none'",
		`script-src ${scriptHash}`,
		"style-src 'unsafe-inline'",
		`img-src ${assetOrigin}${assetPath('')} data:`,
		'font-src data:',
		"connect-src 'none'",
		"form-action 'none'",
		"base-uri 'none'",
		frameAncestorsDirective(frameAncestors),
		`sandbox ${interactiveFrameSandbox}`
	].join('; ');
}

/**
 * Throws unless `runtime` can sit inside a `<script>` element unchanged, so the bytes the browser
 * hashes are exactly the bytes that were built and recorded.
 */
export function assertInlineable(runtime: string) {
	if (/<\/script|<!--|<script/i.test(runtime)) {
		throw new Error('The runtime bundle contains text that would end or change its <script>');
	}
}

/** The type of the element that carries the manifest to the runtime. It is data and never runs. */
export const manifestType = 'application/json';

/**
 * The manifest as the text of a `<script type="application/json">`: JSON with every `<` escaped,
 * so no string in it can end the element or open a comment.
 */
export function manifestText(manifest: unknown) {
	return JSON.stringify(manifest).replace(/</g, '\\u003c');
}

/**
 * The name of the `<meta>` that marks a studio preview (issue 77). The frames server puts it first
 * in `<head>`, where designer content never is, and only on its preview path; the runtime then
 * draws outlines and sends the two preview messages. Designer markup is in `<body>`, where a
 * `<meta>` stays even if the sanitizer kept one, so the runtime only looks in `<head>`.
 */
export const previewMarkerName = 'unicorn-preview';

/**
 * Wraps an interactive artifact's sanitized content, its manifest and the runtime in the complete
 * document. This doesn't sanitize or check: `html`, `css` and `manifest` must be a stored
 * interactive artifact or a prepared preview. The manifest goes first in `<head>`, after the
 * preview marker when there is one, where designer content never is, and the runtime reads it
 * from there (ADR-004).
 */
export function buildInteractiveDocument(
	{ html, css, manifest }: PromotionSource & { manifest: unknown },
	runtime: string,
	{ preview = false }: { preview?: boolean } = {}
) {
	assertInlineable(runtime);
	return `<!doctype html>
<html lang="en">
<head>
${preview ? `<meta name="${previewMarkerName}">\n` : ''}<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<base target="_blank">
<script type="${manifestType}">${manifestText(manifest)}</script>
<style>${css.replace(/<\/style/gi, '<\\/style')}</style>
</head>
<body>${html}<script>${runtime}</script></body>
</html>`;
}

export function interactiveResponseHeaders(options: {
	assetOrigin: string;
	frameAncestors: string;
	scriptHash: string;
	expires: number;
	now: number;
}): Record<string, string> {
	return {
		'Content-Type': 'text/html; charset=utf-8',
		'Content-Security-Policy': interactiveContentSecurityPolicy(options),
		// Only this reader's browser may keep it, and only until the link expires.
		'Cache-Control': `private, max-age=${Math.max(0, Math.floor((options.expires - options.now) / 1000))}`,
		'Referrer-Policy': 'no-referrer',
		'X-Content-Type-Options': 'nosniff'
	};
}
