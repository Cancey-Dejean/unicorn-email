import { v, type Infer } from 'convex/values';
import { internal } from './_generated/api';
import { internalAction, internalMutation, internalQuery } from './_generated/server';
import { candidatesOf, compileTailwind, tailwindPreset, usesTailwind } from './lib/tailwind';
import { spendRate } from './lib/rateLimits';
import { maxSourceLength } from './lib/templateLimits';
import { sha256 } from './lib/sha256';

// Tailwind at publish (issue 43). The studio compiles in the browser for the live preview;
// publishing compiles again here, from the stored source, with the same pinned preset, so the
// artifact never depends on what a browser sent. Results are cached by what they depend on.

const problem = v.object({
	message: v.string(),
	from: v.union(v.number(), v.null()),
	to: v.union(v.number(), v.null()),
	line: v.union(v.number(), v.null())
});

const compileResult = v.union(
	v.object({ ok: v.literal(true), css: v.string() }),
	v.object({ ok: v.literal(false), problems: v.array(problem) })
);

/**
 * The CSS to publish for a template's source: compiled with Tailwind when it imports it, as it
 * is otherwise. Problems come back with their place in the CSS, for the prepublish checks. A
 * compile counts towards the publisher's limit (`RATE_LIMITED`) unless it is cached; ones that
 * fail count too, as they are never cached and publishing stops before its own limit.
 */
export const compileForPublish = internalAction({
	args: { publisherId: v.id('publishers'), html: v.string(), css: v.string() },
	returns: compileResult,
	handler: async (ctx, { publisherId, html, css }): Promise<Infer<typeof compileResult>> => {
		if (!usesTailwind(css)) return { ok: true, css };
		// An interactive draft compiles over both its versions' HTML (issue 77), each up to the limit.
		if (html.length > maxSourceLength * 2 + 1 || css.length > maxSourceLength) {
			return {
				ok: false,
				problems: [
					{
						message: `The HTML and CSS may each be up to ${maxSourceLength.toLocaleString('en-US')} characters.`,
						from: null,
						to: null,
						line: null
					}
				]
			};
		}
		const key = await sha256(JSON.stringify([tailwindPreset.version, css, candidatesOf(html)]));
		const cached: string | null = await ctx.runQuery(internal.tailwind.cached, { key });
		if (cached !== null) return { ok: true, css: cached };

		await ctx.runMutation(internal.tailwind.countCompile, { publisherId });
		const result = await compileTailwind({ html, css });
		if (result.ok) await ctx.runMutation(internal.tailwind.remember, { key, css: result.css });
		return result;
	}
});

export const countCompile = internalMutation({
	args: { publisherId: v.id('publishers') },
	returns: v.null(),
	handler: async (ctx, { publisherId }) => {
		await spendRate(ctx, 'compile', publisherId);
		return null;
	}
});

export const cached = internalQuery({
	args: { key: v.string() },
	returns: v.union(v.string(), v.null()),
	handler: async (ctx, { key }) => {
		const build = await ctx.db
			.query('tailwindBuilds')
			.withIndex('by_key', (q) => q.eq('key', key))
			.unique();
		return build?.css ?? null;
	}
});

export const remember = internalMutation({
	args: { key: v.string(), css: v.string() },
	returns: v.null(),
	handler: async (ctx, { key, css }) => {
		// Two publishes of the same source may compile at once; keep one row.
		const existing = await ctx.db
			.query('tailwindBuilds')
			.withIndex('by_key', (q) => q.eq('key', key))
			.unique();
		if (existing === null) await ctx.db.insert('tailwindBuilds', { key, css });
		return null;
	}
});
