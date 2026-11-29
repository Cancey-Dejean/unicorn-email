// The document an interactive promotion is shown in, and the headers it is served with, by the
// frames server on the third origin (ADR-004, "The third origin" and "The frame").
import { assetPath } from '@/convex/lib/assets';
import { frameAncestorsDirective } from '@/convex/lib/contentOrigin';
import type { PromotionSource } from '@/convex/lib/promotionDocument';

/**
 * The sandbox for interactive frames: scripts, and links that open in a new tab. Never
 * `allow-same-origin`, which with `allow-scripts` would be no sandbox at all. A test fails if it
 * changes; changing it is a change to ADR-004.
 */
export const interactiveFrameSandbox = 'allow-scripts allow-popups allow-popups-to-escape-sandbox';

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

/**
 * Wraps a promotion's sanitized content and the runtime in the complete document. This doesn't
 * sanitize: `html` and `css` must be a stored render artifact.
 */
export function buildInteractiveDocument({ html, css }: PromotionSource, runtime: string) {
	assertInlineable(runtime);
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<base target="_blank">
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
