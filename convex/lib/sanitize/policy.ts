// What designer HTML and CSS may contain once sanitized (issue 44). One policy, used by the
// Convex function that stores render artifacts and by the studio's live preview, so a designer
// previews exactly what readers get. See docs/adr/002-content-trust-boundary.md.
//
// Everything is an allowlist: a tag, attribute, URL scheme or at-rule not named here is removed.

/** Elements kept as they are (their attributes are still filtered). */
export const allowedTags = new Set([
	// Sections and grouping
	'main',
	'header',
	'footer',
	'section',
	'article',
	'aside',
	'nav',
	'div',
	'p',
	'hr',
	'blockquote',
	'figure',
	'figcaption',
	'address',
	'details',
	'summary',
	'center',
	// Headings
	'h1',
	'h2',
	'h3',
	'h4',
	'h5',
	'h6',
	'hgroup',
	// Lists
	'ul',
	'ol',
	'li',
	'dl',
	'dt',
	'dd',
	// Text
	'a',
	'span',
	'br',
	'wbr',
	'strong',
	'em',
	'b',
	'i',
	'u',
	's',
	'small',
	'sub',
	'sup',
	'mark',
	'abbr',
	'cite',
	'q',
	'code',
	'pre',
	'kbd',
	'samp',
	'var',
	'time',
	'data',
	'del',
	'ins',
	'bdi',
	'bdo',
	'ruby',
	'rt',
	'rp',
	// Tables
	'table',
	'caption',
	'colgroup',
	'col',
	'thead',
	'tbody',
	'tfoot',
	'tr',
	'th',
	'td',
	// Images
	'img',
	'picture',
	'source'
]);

/**
 * Elements removed together with everything inside them: code, embedded documents, form
 * controls, and SVG and MathML (foreign content parses differently and can hide markup).
 * Any other element not allowed is unwrapped: it goes, its text stays.
 */
export const droppedWithContent = new Set([
	'script',
	'style',
	'template',
	'noscript',
	'iframe',
	'frame',
	'frameset',
	'object',
	'embed',
	'applet',
	'portal',
	'fencedframe',
	'svg',
	'math',
	'canvas',
	'video',
	'audio',
	'track',
	'input',
	'button',
	'select',
	'option',
	'optgroup',
	'datalist',
	'textarea',
	'output',
	'meter',
	'progress',
	'dialog',
	'title',
	'meta',
	'link',
	'base',
	'head',
	'xmp',
	'plaintext',
	'noembed',
	'noframes',
	'listing',
	'param',
	'slot'
]);

/** Attributes allowed on every kept element, besides `aria-*` and `data-*`. */
export const globalAttributes = new Set(['class', 'id', 'title', 'lang', 'dir', 'role', 'style']);

/** Further attributes allowed on particular elements. */
export const elementAttributes: Record<string, ReadonlySet<string>> = {
	a: new Set(['href']),
	img: new Set(['src', 'srcset', 'sizes', 'alt', 'width', 'height', 'loading', 'decoding']),
	source: new Set(['srcset', 'sizes', 'media', 'type', 'width', 'height']),
	blockquote: new Set(['cite']),
	q: new Set(['cite']),
	del: new Set(['cite', 'datetime']),
	ins: new Set(['cite', 'datetime']),
	time: new Set(['datetime']),
	data: new Set(['value']),
	abbr: new Set(['title']),
	bdo: new Set(['dir']),
	details: new Set(['open']),
	ol: new Set(['start', 'reversed', 'type']),
	ul: new Set(['type']),
	li: new Set(['value']),
	table: new Set(['width', 'border', 'cellpadding', 'cellspacing', 'align', 'bgcolor']),
	col: new Set(['span', 'width']),
	colgroup: new Set(['span', 'width']),
	td: new Set(['colspan', 'rowspan', 'headers', 'width', 'height', 'align', 'valign', 'bgcolor']),
	th: new Set([
		'colspan',
		'rowspan',
		'headers',
		'scope',
		'abbr',
		'width',
		'height',
		'align',
		'valign',
		'bgcolor'
	]),
	tr: new Set(['align', 'valign', 'bgcolor']),
	div: new Set(['align']),
	p: new Set(['align'])
};

/** Attributes whose value is a URL, and what kind of URL each may be. */
export const urlAttributes: Record<string, 'link' | 'image'> = {
	href: 'link',
	cite: 'link',
	src: 'image'
};

/** Image types allowed as `data:` URLs in `src`, `srcset` and CSS. */
export const dataImageTypes = new Set([
	'image/png',
	'image/jpeg',
	'image/gif',
	'image/webp',
	'image/avif',
	'image/svg+xml'
]);

/** Font types allowed as `data:` URLs in `@font-face`. Remote fonts are never allowed. */
export const dataFontTypes = new Set([
	'font/woff2',
	'font/woff',
	'font/ttf',
	'font/otf',
	'application/font-woff',
	'application/font-woff2',
	'application/x-font-woff',
	'application/x-font-ttf',
	'application/octet-stream'
]);

/** At-rules kept in CSS. `@import`, `@namespace` and anything unknown are removed. */
export const allowedAtRules = new Set([
	'media',
	'supports',
	'container',
	'layer',
	'keyframes',
	'-webkit-keyframes',
	'font-face',
	'property',
	'counter-style',
	'scope',
	'starting-style'
]);

/** Properties removed wherever they appear: they bind code or behaviour in old browsers. */
export const blockedProperties = new Set(['behavior', '-moz-binding']);

/** CSS functions that make a declaration be removed. */
export const blockedFunctions = new Set(['expression', 'element', 'paint']);

/** CSS functions whose string arguments are URLs, so they are checked like `url()`. */
export const urlStringFunctions = new Set([
	'image-set',
	'-webkit-image-set',
	'image',
	'cross-fade'
]);
