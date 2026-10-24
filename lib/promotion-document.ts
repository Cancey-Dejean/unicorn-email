export type PromotionSource = {
	/** Sanitized body markup. */
	html: string;
	/** Sanitized, fully compiled CSS. No Tailwind directives, `@import` or remote fonts. */
	css: string;
};

// Applied inside the framed document as defence in depth behind the iframe sandbox:
// no scripts, no network requests except images, styles only from the inlined <style>.
const contentSecurityPolicy = [
	"default-src 'none'",
	"style-src 'unsafe-inline'",
	'img-src https: data:',
	'font-src data:',
	"form-action 'none'"
].join('; ');

/**
 * Wraps a promotion in the complete HTML document rendered by `PromotionFrame`.
 *
 * This does not sanitize. `html` and `css` must already have passed the server-side sanitizer
 * (Phase 4); until then only reviewed sample content may be passed in.
 */
export function promotionDocument({ html, css }: PromotionSource): string {
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy}">
<base target="_blank">
<style>${css}</style>
</head>
<body>${html}</body>
</html>`;
}
