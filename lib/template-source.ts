// Checks and formatting for a template's HTML and CSS in the studio editor (issue 42). Pure, so
// the editor and its tests share them. Nothing here makes the source safe: that is the
// sanitizer's job at publish (issue 44).
import { cssLanguage } from '@codemirror/lang-css';
import { htmlLanguage } from '@codemirror/lang-html';
import { maxManifestComponents } from '@/convex/lib/interactive/manifest';
import { maxDraftManifestLength, maxSourceLength } from '@/convex/lib/templateLimits';

export type Language = 'html' | 'css';

export const languageName: Record<Language, string> = { html: 'HTML', css: 'CSS' };

/** One problem in a source, as a range for the editor to underline. */
export type SourceProblem = {
	severity: 'error' | 'warning';
	from: number;
	to: number;
	message: string;
};

/** Why the draft can't be saved, shown above the code. */
export type SaveBlocker = { language: Language; title: string; description: string };

/** The 1-based line `index` falls on. */
export function lineOf(text: string, index: number) {
	let line = 1;
	for (let i = 0; i < index && i < text.length; i++) if (text[i] === '\n') line++;
	return line;
}

/** Characters as a short count: "41,203". */
export const formatCount = (n: number) => n.toLocaleString('en-US');

/** The message for a source over the limit, or for a change that would put it over. */
export function tooLargeMessage(language: Language, length: number) {
	return `The ${languageName[language]} would be ${formatCount(length)} characters; the limit is ${formatCount(maxSourceLength)}.`;
}

/**
 * The first structural error in a stylesheet: a block never closed, a `}` with nothing to
 * close, or a comment or string never ended. These change what every rule after them means,
 * so the draft isn't saved until they're fixed. Escapes (`.w-\[2px\]`) and braces inside
 * strings and comments don't count.
 */
export function cssStructureError(css: string): SourceProblem | null {
	const open: number[] = [];
	for (let i = 0; i < css.length; i++) {
		const c = css[i];
		if (c === '\\') {
			i++;
		} else if (c === '/' && css[i + 1] === '*') {
			const end = css.indexOf('*/', i + 2);
			if (end === -1) {
				return {
					severity: 'error',
					from: i,
					to: i + 2,
					message: `A comment opened on line ${lineOf(css, i)} is never closed.`
				};
			}
			i = end + 1;
		} else if (c === '"' || c === "'") {
			let j = i + 1;
			while (j < css.length && css[j] !== c && css[j] !== '\n') j += css[j] === '\\' ? 2 : 1;
			if (css[j] !== c) {
				return {
					severity: 'error',
					from: i,
					to: Math.min(j, css.length),
					message: `A string opened on line ${lineOf(css, i)} is never closed.`
				};
			}
			i = j;
		} else if (c === '{') {
			open.push(i);
		} else if (c === '}') {
			if (open.pop() === undefined) {
				return {
					severity: 'error',
					from: i,
					to: i + 1,
					message: `The “}” on line ${lineOf(css, i)} has no block to close.`
				};
			}
		}
	}
	const unclosed = open.at(-1);
	if (unclosed === undefined) return null;
	return {
		severity: 'error',
		from: unclosed,
		to: unclosed + 1,
		message: `The “{” on line ${lineOf(css, unclosed)} is never closed.`
	};
}

/** Error nodes the parser recovered from, merged where they touch, as warnings. */
function syntaxWarnings(
	parser: typeof cssLanguage.parser,
	text: string,
	message: string
): SourceProblem[] {
	const problems: SourceProblem[] = [];
	parser.parse(text).iterate({
		enter(node) {
			if (!node.type.isError) return;
			const last = problems.at(-1);
			if (last && node.from <= last.to) {
				last.to = Math.max(last.to, node.to);
				return;
			}
			problems.push({ severity: 'warning', from: node.from, to: node.to, message });
		}
	});
	return problems;
}

/** Problems to underline in the CSS: the structural error, else what the parser found. */
export function cssProblems(css: string): SourceProblem[] {
	const structure = cssStructureError(css);
	if (structure) return [structure];
	return syntaxWarnings(cssLanguage.parser, css, 'This doesn’t look like valid CSS.');
}

/**
 * Problems to underline in the HTML. Browsers repair broken HTML, so these are warnings and
 * never stop a save: a close tag with no open tag, and markup the parser had to skip.
 */
export function htmlProblems(html: string): SourceProblem[] {
	const problems = syntaxWarnings(htmlLanguage.parser, html, 'This doesn’t look like valid HTML.');
	htmlLanguage.parser.parse(html).iterate({
		enter(node) {
			if (node.name !== 'MismatchedCloseTag') return;
			const tag = html.slice(node.from, node.to);
			problems.push({
				severity: 'warning',
				from: node.from,
				to: node.to,
				message: `${tag} doesn’t close an open element.`
			});
		}
	});
	return problems.sort((a, b) => a.from - b.from);
}

/**
 * Why the draft can't be saved as it stands, or null when it can. `interactive` is an interactive
 * draft's components and static version (issue 77), held to the limits `templates` sets.
 */
export function saveBlocker(
	html: string,
	css: string,
	interactive?: { manifest: unknown[]; fallbackHtml: string }
): SaveBlocker | null {
	if (interactive && interactive.fallbackHtml.length > maxSourceLength) {
		return {
			language: 'html',
			title: 'Not saved: the static version is too long',
			description: `It has ${formatCount(interactive.fallbackHtml.length)} characters; the limit is ${formatCount(maxSourceLength)}. Your last saved version is safe; shorten it and saving resumes.`
		};
	}
	if (
		interactive &&
		(interactive.manifest.length > maxManifestComponents ||
			JSON.stringify(interactive.manifest).length > maxDraftManifestLength)
	) {
		return {
			language: 'html',
			title: 'Not saved: too many components, or their props are too long',
			description: `A promotion places up to ${maxManifestComponents} components. Your last saved version is safe; remove one or shorten its props and saving resumes.`
		};
	}
	for (const [language, text] of [
		['html', html],
		['css', css]
	] as const) {
		if (text.length > maxSourceLength) {
			return {
				language,
				title: `Not saved: the ${languageName[language]} is too long`,
				description: `${tooLargeMessage(language, text.length)} Your last saved version is safe; shorten it and saving resumes.`
			};
		}
	}
	const structure = cssStructureError(css);
	if (structure) {
		return {
			language: 'css',
			title: 'Not saved: the CSS has an error',
			description: `${structure.message} Your last saved version is safe; fix this and saving resumes.`
		};
	}
	return null;
}

/**
 * The source reformatted by Prettier, loaded on first use so it stays out of the page bundle.
 * Throws with Prettier's message when the source can't be parsed.
 */
export async function formatSource(language: Language, text: string): Promise<string> {
	const [prettier, plugin] = await Promise.all([
		import('prettier/standalone'),
		language === 'html' ? import('prettier/plugins/html') : import('prettier/plugins/postcss')
	]);
	return await prettier.format(text, {
		parser: language,
		plugins: [plugin],
		useTabs: true,
		printWidth: 100
	});
}
