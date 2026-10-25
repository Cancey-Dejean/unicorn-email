import { dataFontTypes, dataImageTypes } from './policy';

/**
 * What a URL is for, and so what it may be:
 * - `link`: a destination the reader clicks, or a citation. `https:` only.
 * - `image`: `https:`, or a `data:` URL of an image type.
 * - `font`: a `data:` URL of a font type. Remote fonts are never loaded.
 */
export type UrlKind = 'link' | 'image' | 'font';

/** Whether `value` may be used as a URL of this kind. Relative URLs are never allowed. */
export function isAllowedUrl(value: string, kind: UrlKind): boolean {
	let url: URL;
	try {
		// The URL parser strips the whitespace and control characters browsers ignore, so
		// "java\tscript:" is read as the browser would read it.
		url = new URL(value.trim());
	} catch {
		return false;
	}
	if (url.protocol === 'https:') return kind !== 'font' && url.hostname !== '';
	if (url.protocol === 'data:' && kind !== 'link') {
		const type = url.pathname.split(/[;,]/, 1)[0]?.trim().toLowerCase() ?? '';
		return (kind === 'image' ? dataImageTypes : dataFontTypes).has(type);
	}
	return false;
}

/**
 * The URLs in a `srcset` attribute, split as the HTML standard's "parse a srcset attribute"
 * algorithm does: a URL runs to the next whitespace, and commas only separate candidates when
 * they end a URL or follow its descriptors. So the comma inside a `data:` URL stays in it.
 */
export function srcsetUrls(srcset: string): string[] {
	const urls: string[] = [];
	let position = 0;
	const isSpace = (char: string | undefined) => char !== undefined && /[\t\n\f\r ]/.test(char);
	while (position < srcset.length) {
		while (isSpace(srcset[position]) || srcset[position] === ',') position++;
		if (position >= srcset.length) break;
		const start = position;
		while (position < srcset.length && !isSpace(srcset[position])) position++;
		let url = srcset.slice(start, position);
		if (url.endsWith(',')) {
			url = url.replace(/,+$/, '');
		} else {
			// Skip the descriptors, up to the comma that ends this candidate.
			let depth = 0;
			while (position < srcset.length) {
				const char = srcset[position];
				if (char === '(') depth++;
				else if (char === ')') depth = Math.max(0, depth - 1);
				else if (char === ',' && depth === 0) break;
				position++;
			}
		}
		if (url) urls.push(url);
	}
	return urls;
}
