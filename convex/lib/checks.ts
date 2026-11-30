// Prepublish checks (issue 47): what stops a template being published, and what's worth fixing.
// Pure, like the sanitizer it builds on, so the editor's Publish panel shows them while the
// designer works, and publishing (Phase 5) runs them again on the server and refuses a draft
// with any blocking result. Every result names the places in the source it's about.
import { parseFragment, type DefaultTreeAdapterMap } from 'parse5';
import { assetPath } from './assets';
import { srcsetUrls } from './sanitize/urls';
import { sanitizePromotion } from './sanitize';
import type { Removal } from './sanitize/removal';
import { usesTailwind, withoutTailwindImport, type TailwindProblem } from './tailwind';
import { maxArtifactBytes } from './templateLimits';

export type CheckLevel = 'blocking' | 'warning' | 'pass';

/** One place a check is about. */
export type CheckPlace = {
	language: 'html' | 'css';
	/** 1-based line, when known. */
	line: number | null;
	/** Offsets to select in the editor, when known. */
	from: number | null;
	to: number | null;
	/** What is there, in a few words: "<script>", "onerror on <img>", "@import". */
	what: string;
};

export type Check = {
	id:
		| 'markup'
		| 'links'
		| 'images'
		| 'styles'
		| 'tailwind'
		| 'assets'
		| 'alt'
		| 'size'
		// An interactive draft's own (issue 77, `convex/lib/interactive/publishChecks.ts`).
		| 'components'
		| 'static-version';
	level: CheckLevel;
	title: string;
	detail: string;
	places: CheckPlace[];
};

/** Above this the promotion still publishes, but loads slowly on a phone. */
export const largeArtifactBytes = 150_000;

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

function placeOf(removal: Removal): CheckPlace {
	return {
		language: removal.where,
		line: removal.line,
		from: removal.from,
		to: removal.to,
		what: removal.what
	};
}

/** The reasons, joined, without repeats: "scripts can’t run in a promotion; …". */
function reasons(removals: Removal[]) {
	const unique = [...new Set(removals.map((r) => r.reason))];
	const text = unique.slice(0, 3).join('; ');
	return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

type Element = DefaultTreeAdapterMap['element'];
type ParentNode = DefaultTreeAdapterMap['parentNode'];

function elements(html: string): Element[] {
	const found: Element[] = [];
	const visit = (parent: ParentNode) => {
		for (const node of parent.childNodes) {
			if (!('tagName' in node)) continue;
			found.push(node);
			visit(node);
		}
	};
	visit(parseFragment(html, { sourceCodeLocationInfo: true }));
	return found;
}

function startTagPlace(element: Element, what: string): CheckPlace {
	const tag = element.sourceCodeLocation?.startTag ?? element.sourceCodeLocation;
	return {
		language: 'html',
		line: tag?.startLine ?? null,
		from: tag?.startOffset ?? null,
		to: tag?.endOffset ?? null,
		what
	};
}

function lineAt(text: string, index: number) {
	return text.slice(0, index).split('\n').length;
}

/** A web address in CSS or a style attribute, where any address is something to load. */
const cssUrl = /https:[^\s"')]+/gi;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Uses of an uploaded asset whose ID isn't one of the publisher's (deleted, or never theirs). */
function missingAssets(
	sources: { language: 'html' | 'css'; text: string }[],
	assets: { origin: string; ids: ReadonlySet<string> }
): CheckPlace[] {
	const pattern = new RegExp(
		`${escapeRegExp(assets.origin)}${escapeRegExp(assetPath(''))}([A-Za-z0-9_]+)`,
		'g'
	);
	const places: CheckPlace[] = [];
	for (const { language, text } of sources) {
		for (const match of text.matchAll(pattern)) {
			if (assets.ids.has(match[1]!)) continue;
			places.push({
				language,
				line: lineAt(text, match.index),
				from: match.index,
				to: match.index + match[0].length,
				what: 'a deleted or unknown image'
			});
		}
	}
	return places;
}

/** Images loaded from anywhere but Unicorn Email, which would learn who opened the promotion. */
function remoteImages(
	all: Element[],
	css: string,
	assets: { origin: string; ids: ReadonlySet<string> }
): CheckPlace[] {
	const ours = `${assets.origin}${assetPath('')}`;
	const remote = (url: string) => /^\s*https:/i.test(url) && !url.trim().startsWith(ours);
	const what = 'an image on another site';
	const places: CheckPlace[] = [];
	for (const element of all) {
		const urls = element.attrs.flatMap(({ name, value }) => {
			if (name === 'src') return [value];
			if (name === 'srcset') return srcsetUrls(value);
			return name === 'style' ? [...value.matchAll(cssUrl)].map((match) => match[0]) : [];
		});
		if (urls.some(remote)) places.push(startTagPlace(element, what));
	}
	// Comments load nothing. Blanked rather than removed, so places stay right.
	const code = css.replace(/\/\*[\s\S]*?\*\//g, (comment) => ' '.repeat(comment.length));
	for (const match of code.matchAll(cssUrl)) {
		if (!remote(match[0])) continue;
		places.push({
			language: 'css',
			line: lineAt(css, match.index),
			from: match.index,
			to: match.index + match[0].length,
			what
		});
	}
	return places;
}

/**
 * The checks for a template's source, in the order they're listed.
 *
 * - `css` is the designer's CSS. With Tailwind, `compiledCss` is Tailwind's output when it
 *   compiled and `tailwindProblems` why it didn't; the generated CSS isn't checked, as it comes
 *   from the fixed preset, but it counts towards the size.
 * - `assets` are the publisher's uploads: the origin their URLs start with, and their IDs.
 */
export function prepublishChecks({
	html,
	css,
	compiledCss,
	tailwindProblems,
	assets,
	slots = false
}: {
	html: string;
	css: string;
	compiledCss: string | null;
	tailwindProblems: TailwindProblem[];
	assets: { origin: string; ids: ReadonlySet<string> };
	/** An interactive draft's HTML (issue 77): its `<unicorn-slot>` elements are kept, not reported. */
	slots?: boolean;
}): Check[] {
	const tailwind = usesTailwind(css);
	const designerCss = tailwind ? withoutTailwindImport(css) : css;
	const checked = sanitizePromotion({ html, css: designerCss }, { slots });
	const removals = checked.ok ? checked.removed : [];
	const of = (kind: Removal['kind']) => removals.filter((r) => r.kind === kind);
	const checks: Check[] = [];

	const markup = of('markup');
	checks.push(
		markup.length
			? {
					id: 'markup',
					level: 'blocking',
					title: `${plural(markup.length, 'thing isn’t', 'things aren’t')} allowed in the HTML`,
					detail: `${reasons(markup)} They’re removed when published.`,
					places: markup.map(placeOf)
				}
			: {
					id: 'markup',
					level: 'pass',
					title: 'No scripts or disallowed markup',
					detail: 'Nothing that runs code, embeds pages or collects input.',
					places: []
				}
	);

	const badLinks = of('link');
	const all = elements(html);
	const anchors = all.filter((e) => e.tagName === 'a');
	const nowhere = anchors.filter(
		(a) => !a.attrs.some((attribute) => attribute.name === 'href' && attribute.value.trim())
	);
	checks.push(
		badLinks.length
			? {
					id: 'links',
					level: 'blocking',
					title: `${plural(badLinks.length, 'link doesn’t', 'links don’t')} use https`,
					detail: 'Links must be complete https:// addresses, such as https://example.com/autumn.',
					places: badLinks.map(placeOf)
				}
			: nowhere.length
				? {
						id: 'links',
						level: 'warning',
						title: `${plural(nowhere.length, 'link goes', 'links go')} nowhere`,
						detail: 'Add an https:// address to href, or make it plain text.',
						places: nowhere.map((a) => startTagPlace(a, '<a> without href'))
					}
				: {
						id: 'links',
						level: 'pass',
						title: 'Links use https',
						detail: `${plural(anchors.length, 'link', 'links')} checked.`,
						places: []
					}
	);

	const badImages = [...of('image').map(placeOf), ...remoteImages(all, designerCss, assets)];
	checks.push(
		badImages.length
			? {
					id: 'images',
					level: 'blocking',
					title: `${plural(badImages.length, 'image doesn’t', 'images don’t')} load safely`,
					detail:
						'Use an image from Images. An image on another site can tell that site who opens your promotion.',
					places: badImages
				}
			: {
					id: 'images',
					level: 'pass',
					title: 'Images come from Unicorn Email',
					detail: 'Uploaded through Images, so no other site sees who opens your promotion.',
					places: []
				}
	);

	const styles = of('style');
	checks.push(
		styles.length
			? {
					id: 'styles',
					level: 'blocking',
					title: `${plural(styles.length, 'style isn’t', 'styles aren’t')} allowed`,
					detail: `${reasons(styles)} They’re removed when published.`,
					places: styles.map(placeOf)
				}
			: {
					id: 'styles',
					level: 'pass',
					title: 'No remote stylesheets or fonts',
					detail: 'All the styles are in this promotion.',
					places: []
				}
	);

	if (tailwind) {
		checks.push(
			tailwindProblems.length
				? {
						id: 'tailwind',
						level: 'blocking',
						title: 'Tailwind didn’t compile',
						detail: tailwindProblems[0]!.message,
						places: tailwindProblems.map((p) => ({
							language: 'css',
							line: p.line,
							from: p.from,
							to: p.to,
							what: 'Tailwind'
						}))
					}
				: {
						id: 'tailwind',
						level: 'pass',
						title: 'Tailwind compiled',
						detail: 'With the fixed preset.',
						places: []
					}
		);
	}

	const missing = missingAssets(
		[
			{ language: 'html', text: html },
			{ language: 'css', text: css }
		],
		assets
	);
	checks.push(
		missing.length
			? {
					id: 'assets',
					level: 'blocking',
					title: `${plural(missing.length, 'image is', 'images are')} missing`,
					detail: 'It was deleted, or isn’t one of yours. Insert one from Images instead.',
					places: missing
				}
			: {
					id: 'assets',
					level: 'pass',
					title: 'Uploaded images are all there',
					detail: 'Every uploaded image used here still exists.',
					places: []
				}
	);

	const noAlt = all.filter(
		(e) => e.tagName === 'img' && !e.attrs.some((attribute) => attribute.name === 'alt')
	);
	checks.push(
		noAlt.length
			? {
					id: 'alt',
					level: 'warning',
					title: `${plural(noAlt.length, 'image has', 'images have')} no alt text`,
					detail:
						'Describe each image for people who can’t see it, or use alt="" if it’s decorative.',
					places: noAlt.map((img) => startTagPlace(img, '<img> without alt'))
				}
			: {
					id: 'alt',
					level: 'pass',
					title: 'Images have alt text',
					detail: 'Or there are none.',
					places: []
				}
	);

	// The size readers download: the sanitized HTML and the CSS as it will be published.
	const published = sanitizePromotion({ html, css: compiledCss ?? designerCss });
	const kb = (bytes: number) => `${Math.ceil(bytes / 1000)} KB`;
	if (!published.ok) {
		checks.push({
			id: 'size',
			level: 'blocking',
			title: 'Too large',
			detail: published.reason,
			places: []
		});
	} else {
		const encoder = new TextEncoder();
		const bytes =
			encoder.encode(published.html).byteLength + encoder.encode(published.css).byteLength;
		checks.push(
			bytes > largeArtifactBytes
				? {
						id: 'size',
						level: 'warning',
						title: 'Large',
						detail: `${kb(bytes)}, which loads slowly on a phone. Under ${kb(largeArtifactBytes)} is better; the limit is ${kb(maxArtifactBytes)}.`,
						places: []
					}
				: {
						id: 'size',
						level: 'pass',
						title: 'Size is fine',
						detail: `${kb(bytes)} of ${kb(maxArtifactBytes)} allowed.`,
						places: []
					}
		);
	}

	return checks;
}

/** Counts by level, for the Publish panel's badge. */
export function countChecks(checks: Check[]): Record<CheckLevel, number> {
	return {
		blocking: checks.filter((c) => c.level === 'blocking').length,
		warning: checks.filter((c) => c.level === 'warning').length,
		pass: checks.filter((c) => c.level === 'pass').length
	};
}
