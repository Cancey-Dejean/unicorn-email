import type { CssNode, Declaration, EnterOrLeaveFn } from 'css-tree';
import generate from 'css-tree/generator';
import parse from 'css-tree/parser';
import walk from 'css-tree/walker';
import { allowedAtRules, blockedFunctions, blockedProperties, urlStringFunctions } from './policy';
import type { Place, Removal } from './removal';
import { isAllowedUrl, type UrlKind } from './urls';

/**
 * Why a declaration can't stay, or `null` when it can. Every URL in it is checked: `url()`,
 * the strings in `image-set()` and the like, and the raw text css-tree leaves unparsed, which
 * includes every custom property's value.
 */
function declarationProblem(declaration: Declaration, urlKind: UrlKind): string | null {
	const property = declaration.property.toLowerCase();
	if (blockedProperties.has(property)) return `${property} binds code to the page`;

	let problem: string | null = null;
	const checkUrl = (url: string) => {
		if (!problem && !isAllowedUrl(url, urlKind)) problem = disallowedUrlReason(url, urlKind);
	};
	walk(declaration.value, {
		enter(node: CssNode) {
			if (problem) return walk.break;
			if (node.type === 'Url') checkUrl(node.value);
			else if (node.type === 'Function') {
				const name = node.name.toLowerCase();
				if (blockedFunctions.has(name)) problem = `${name}() isn’t allowed`;
				else if (urlStringFunctions.has(name)) {
					walk(node, {
						enter(child: CssNode) {
							if (child.type === 'String') checkUrl(child.value);
						}
					});
				}
			} else if (node.type === 'Raw') {
				problem = rawProblem(node.value, urlKind);
			}
		}
	});
	return problem;
}

const urlPattern = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)/gi;

/** The same checks on text css-tree didn't parse, such as a custom property's value. */
function rawProblem(text: string, urlKind: UrlKind): string | null {
	const urls = [...text.matchAll(urlPattern)];
	for (const match of urls) {
		const url = match[1] ?? match[2] ?? match[3] ?? '';
		if (!isAllowedUrl(url, urlKind)) return disallowedUrlReason(url, urlKind);
	}
	const lower = text.toLowerCase();
	if ((lower.match(/url\s*\(/g)?.length ?? 0) !== urls.length) {
		return 'it has a URL that can’t be checked';
	}
	// An escape can spell a function's name, as in `u\72l(`, so escapes and calls don't mix here.
	if (lower.includes('\\') && lower.includes('(')) return 'escaped function names aren’t allowed';
	for (const name of [...blockedFunctions, ...urlStringFunctions]) {
		if (lower.includes(`${name}(`)) return `${name}() isn’t allowed here`;
	}
	return null;
}

function disallowedUrlReason(url: string, kind: UrlKind): string {
	const shown = url.length > 60 ? `${url.slice(0, 57)}…` : url;
	if (kind === 'font') return `fonts must be embedded as data: URLs, not loaded from “${shown}”`;
	return `only https: and data: image URLs are allowed, not “${shown}”`;
}

/** Keeps a `<` out of the output, so the CSS can't close the `<style>` it is placed in. */
function escapeAngleBrackets(css: string): string {
	return css.replaceAll('<', '\\3c ');
}

/**
 * Sanitizes a stylesheet: removes at-rules not in the policy (including `@import`), and
 * declarations with a disallowed URL, function or property. Comments are dropped and the
 * output is compact.
 */
export function sanitizeStylesheet(css: string): { css: string; removed: Removal[] } {
	const removed: Removal[] = [];
	const ast = parse(css, { positions: true, parseCustomProperty: false, onParseError() {} });
	removeDisallowed(ast, removed, 'css', null);
	return { css: escapeAngleBrackets(generate(ast)), removed };
}

/** Sanitizes a `style` attribute's declarations. Removals are placed at the attribute. */
export function sanitizeStyleAttribute(
	style: string,
	place: Place
): { style: string; removed: Removal[] } {
	const removed: Removal[] = [];
	const ast = parse(style, {
		context: 'declarationList',
		parseCustomProperty: false,
		onParseError() {}
	});
	removeDisallowed(ast, removed, 'html', place);
	return { style: escapeAngleBrackets(generate(ast)), removed };
}

function removeDisallowed(
	ast: CssNode,
	removed: Removal[],
	where: Removal['where'],
	/** Where every removal is placed, for a `style` attribute; null places each at its node. */
	fixed: Place | null
) {
	// The walker allows removing the current item from its list while walking.
	const enter: EnterOrLeaveFn = function (node, item, list) {
		const at: Place = fixed ?? {
			line: node.loc?.start.line ?? null,
			from: node.loc?.start.offset ?? null,
			to: node.loc?.end.offset ?? null
		};
		if (node.type === 'Atrule') {
			const name = node.name.toLowerCase();
			if (!allowedAtRules.has(name)) {
				list?.remove(item);
				removed.push({
					where,
					kind: 'style',
					...at,
					what: `@${name}`,
					reason:
						name === 'import'
							? 'stylesheets can’t load other stylesheets'
							: `@${name} isn’t allowed`
				});
				return walk.skip;
			}
		} else if (node.type === 'Declaration') {
			const inFontFace = this.atrule?.name.toLowerCase() === 'font-face';
			const problem = declarationProblem(node, inFontFace ? 'font' : 'image');
			if (problem) {
				list?.remove(item);
				removed.push({ where, kind: 'style', ...at, what: node.property, reason: problem });
			}
			return walk.skip;
		} else if (node.type === 'Raw' && list) {
			// Text css-tree couldn't read as a rule: keep it only if it holds nothing to load.
			const problem = rawProblem(node.value, 'image');
			if (problem || /@import/i.test(node.value)) {
				list.remove(item);
				removed.push({
					where,
					kind: 'style',
					...at,
					what: 'unreadable CSS',
					reason: problem ?? '@import'
				});
			}
		}
	};
	walk(ast, enter);
}
