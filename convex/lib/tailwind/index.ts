// Tailwind for promotions (issue 43). A template uses Tailwind when its CSS starts from
// `@import "tailwindcss";`, as in any Tailwind v4 project; that import loads the fixed preset in
// `preset.generated.ts` and nothing else. The rest of the CSS may use Tailwind's directives
// (`@theme`, `@apply`, `@utility`, `@variant`, `@custom-variant`) but not `@plugin`, `@config`
// or other imports.
//
// Pure and free of Node, like the sanitizer: the studio compiles in a Web Worker for the live
// preview, and Convex compiles again at publish, with the same code and preset.
import type { CssNode, EnterOrLeaveFn } from 'css-tree';
import parse from 'css-tree/parser';
import walk from 'css-tree/walker';
import { parseFragment, type DefaultTreeAdapterMap } from 'parse5';
import { compile } from 'tailwindcss';
import { maxArtifactBytes } from '../templateLimits';
import { tailwindPreset } from './preset.generated';

/** The line that turns Tailwind on, as Use Tailwind CSS writes it. */
export const tailwindImport = '@import "tailwindcss";';

/** Longest a compile may take before its result is refused. */
export const compileTimeLimitMs = 5_000;

/** Something that stops a compile, at a range of the CSS when it has one. */
export type TailwindProblem = {
	message: string;
	/** Offsets into the CSS, for the editor to underline. */
	from: number | null;
	to: number | null;
	/** 1-based line in the CSS. */
	line: number | null;
};

export type CompileResult = { ok: true; css: string } | { ok: false; problems: TailwindProblem[] };

type AtRule = { name: string; prelude: string; from: number; to: number; line: number };

/** The top-level at-rules of `css`, with their position. Unreadable CSS gives none. */
function atRules(css: string): AtRule[] {
	const found: AtRule[] = [];
	let ast: CssNode;
	try {
		ast = parse(css, {
			positions: true,
			parseAtrulePrelude: false,
			parseRulePrelude: false,
			parseValue: false,
			onParseError() {}
		});
	} catch {
		return found;
	}
	const enter: EnterOrLeaveFn = function (node) {
		if (node.type !== 'Atrule') return;
		const prelude = node.prelude?.type === 'Raw' ? node.prelude.value.trim() : '';
		found.push({
			name: node.name.toLowerCase(),
			prelude,
			from: node.loc?.start.offset ?? 0,
			to: node.loc?.end.offset ?? 0,
			line: node.loc?.start.line ?? 1
		});
	};
	walk(ast, enter);
	return found;
}

const isPresetImport = (rule: AtRule) =>
	rule.name === 'import' && /^(["'])tailwindcss\1(\s|$)/.test(rule.prelude);

/** Whether this CSS is compiled with Tailwind: it imports the preset. */
export function usesTailwind(css: string): boolean {
	return atRules(css).some(isPresetImport);
}

/** The CSS with Tailwind turned on (the import added at the top) or off (every import removed). */
export function setTailwind(css: string, on: boolean): string {
	const imports = atRules(css).filter(isPresetImport);
	if (on) return imports.length ? css : `${tailwindImport}\n\n${css}`;
	let out = css;
	for (const rule of [...imports].reverse()) {
		const after = out.slice(rule.to).replace(/^[ \t]*\n?(?:[ \t]*\n)?/, '');
		out = out.slice(0, rule.from) + after;
	}
	return out;
}

/**
 * The CSS with the preset's import blanked out by spaces, so every other offset stays where it
 * was. The prepublish checks sanitize this: the import is how Tailwind is turned on, not a
 * stylesheet the promotion loads.
 */
export function withoutTailwindImport(css: string): string {
	let out = css;
	for (const rule of atRules(css).filter(isPresetImport)) {
		out = out.slice(0, rule.from) + ' '.repeat(rule.to - rule.from) + out.slice(rule.to);
	}
	return out;
}

/**
 * Directives the fixed preset doesn't allow, each at its place in the CSS. The editor
 * underlines these while typing; a compile refuses CSS that has any.
 */
export function tailwindProblems(css: string): TailwindProblem[] {
	const problems: TailwindProblem[] = [];
	for (const rule of atRules(css)) {
		const message = directiveMessage(rule);
		if (message) problems.push({ message, from: rule.from, to: rule.to, line: rule.line });
	}
	return problems;
}

function directiveMessage(rule: AtRule): string | null {
	switch (rule.name) {
		case 'plugin':
			return 'Tailwind plugins aren’t available here: promotions use a fixed preset. Remove @plugin, and write the styles with @utility or plain CSS.';
		case 'config':
			return 'Config files aren’t available here: promotions use a fixed preset. Remove @config, and set theme values in @theme instead.';
		case 'source':
			return 'Remove @source: Tailwind reads the classes from this promotion’s HTML.';
		case 'reference':
			return 'Remove @reference: there are no other stylesheets to refer to.';
		case 'tailwind':
			return '@tailwind is from Tailwind v3. Use @import "tailwindcss"; at the top instead.';
		case 'import':
			return isPresetImport(rule)
				? null
				: 'Only @import "tailwindcss"; is allowed. Other stylesheets can’t be loaded; paste their CSS in instead.';
		default:
			return null;
	}
}

type ParentNode = DefaultTreeAdapterMap['parentNode'];

/** The class names in `html`, which are the candidates Tailwind generates utilities for. */
export function candidatesOf(html: string): string[] {
	const found = new Set<string>();
	const visit = (parent: ParentNode) => {
		for (const node of parent.childNodes) {
			if (!('tagName' in node)) continue;
			const classes = node.attrs.find((attribute) => attribute.name === 'class')?.value;
			for (const name of classes?.split(/\s+/) ?? []) if (name) found.add(name);
			visit(node);
		}
	};
	visit(parseFragment(html));
	return [...found].sort();
}

/** What to do about Tailwind's commonest errors, added to its own message. */
function advice(message: string): string {
	if (/unknown utility class/i.test(message)) {
		return ' Check the spelling, or define it with @theme or @utility.';
	}
	if (/circular dependency/i.test(message)) return ' A class can’t @apply itself, even indirectly.';
	return '';
}

/** Turns Tailwind's error message into a problem at the line it is about, when it can. */
function locate(tailwindMessage: string, css: string): TailwindProblem {
	const message = `${tailwindMessage.replace(/\.?$/, '.')}${advice(tailwindMessage)}`;
	// Tailwind quotes the class or name it couldn't use, e.g. `Cannot apply unknown utility
	// class `bg-brand``; the first place it appears in the CSS is where to look.
	const quoted = /`([^`]+)`/.exec(tailwindMessage)?.[1];
	const from = quoted ? css.indexOf(quoted) : -1;
	if (from < 0) return { message, from: null, to: null, line: null };
	const line = css.slice(0, from).split('\n').length;
	return { message, from, to: from + quoted!.length, line };
}

/**
 * Compiles a template's CSS with Tailwind against the fixed preset, generating utilities for
 * the classes in its HTML. CSS that doesn't import Tailwind is returned as it is.
 */
export async function compileTailwind({
	html,
	css
}: {
	html: string;
	css: string;
}): Promise<CompileResult> {
	if (!usesTailwind(css)) return { ok: true, css };
	const refused = tailwindProblems(css);
	if (refused.length) return { ok: false, problems: refused };

	const started = Date.now();
	let output: string;
	try {
		const compiler = await compile(css, {
			base: '/',
			loadStylesheet: async (id) => {
				if (id !== 'tailwindcss')
					throw new Error(`Only @import "tailwindcss"; is allowed, not \`${id}\`.`);
				return { path: 'tailwindcss/index.css', base: '/', content: tailwindPreset.css };
			},
			loadModule: async (id) => {
				throw new Error(`Plugins and config files aren’t available, so \`${id}\` can’t be loaded.`);
			}
		});
		output = compiler.build(candidatesOf(html));
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		return { ok: false, problems: [locate(message, css)] };
	}

	const problems: TailwindProblem[] = [];
	if (Date.now() - started > compileTimeLimitMs) {
		problems.push({
			message: `Tailwind took longer than ${compileTimeLimitMs / 1000} seconds. Use fewer classes or a shorter @theme.`,
			from: null,
			to: null,
			line: null
		});
	}
	const bytes = new TextEncoder().encode(output).byteLength;
	if (bytes > maxArtifactBytes) {
		problems.push({
			message: `The compiled CSS is ${bytes.toLocaleString('en-US')} bytes; the limit is ${maxArtifactBytes.toLocaleString('en-US')}. Use fewer classes.`,
			from: null,
			to: null,
			line: null
		});
	}
	return problems.length ? { ok: false, problems } : { ok: true, css: output };
}

export { tailwindPreset };
