// The complete HTML document a promotion is shown in (ADR-002). Shared by the app, which renders
// it into the frame with `srcdoc`, and by the content origin (issue 61), which serves it from its
// own URL, so both show exactly the same thing.
import { assetPath } from './assets';

export type PromotionSource = {
	/** Sanitized body markup. */
	html: string;
	/** Sanitized, fully compiled CSS. No Tailwind directives, `@import` or remote fonts. */
	css: string;
};

/**
 * The iframe sandbox for every promotion, in the reader and the studio preview alike. No
 * `allow-scripts` and no `allow-same-origin`: the content can't run code and gets an opaque
 * origin, so it can't reach the app's cookies, storage, session tokens or DOM. The two popup flags
 * only let a link the reader clicks open in a new tab. See docs/adr/002-content-trust-boundary.md.
 */
export const promotionFrameSandbox = 'allow-popups allow-popups-to-escape-sandbox';

/**
 * Applied inside the framed document as defence in depth behind the iframe sandbox: no scripts,
 * no network requests except images uploaded to Unicorn Email, styles only from the inlined
 * `<style>`. An image on another site would tell that site who opened the promotion.
 * `assetOrigin` is the Convex site URL that serves uploads, or empty when it isn't known.
 */
export function promotionContentSecurityPolicy(assetOrigin: string) {
	return [
		"default-src 'none'",
		"style-src 'unsafe-inline'",
		`img-src ${assetOrigin ? `${assetOrigin}${assetPath('')} ` : ''}data:`,
		'font-src data:',
		"form-action 'none'"
	].join('; ');
}

/**
 * Wraps a promotion in its complete HTML document.
 *
 * This does not sanitize. `html` and `css` must be a stored render artifact, or a draft passed
 * through the same sanitizer (`convex/lib/sanitize`), as the studio's previews do.
 */
export function buildPromotionDocument({ html, css }: PromotionSource, assetOrigin: string) {
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${promotionContentSecurityPolicy(assetOrigin)}">
<base target="_blank">
<style>${css.replace(/<\/style/gi, '<\\/style')}</style>
</head>
<body>${html}</body>
</html>`;
}
