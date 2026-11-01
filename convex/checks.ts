import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { internalAction, internalQuery, type ActionCtx } from './_generated/server';
import { prepublishChecks, type Check } from './lib/checks';
import { usesTailwind } from './lib/tailwind';

// Prepublish checks on the server (issue 47). The editor shows the same checks while the
// designer works; publishing (Phase 5) runs them again here, from the stored source, and
// refuses a template with any blocking result. Nothing the browser sends is trusted for this.

/** What the checks need from the database: the source and the publisher's asset IDs. */
export const inputs = internalQuery({
	args: { templateId: v.id('templates') },
	returns: v.union(
		v.object({
			publisherId: v.id('publishers'),
			html: v.string(),
			css: v.string(),
			assetIds: v.array(v.string())
		}),
		v.null()
	),
	handler: async (ctx, { templateId }) => {
		const template = await ctx.db.get(templateId);
		if (template === null) return null;
		const assets = await ctx.db
			.query('assets')
			.withIndex('by_publisher', (q) => q.eq('publisherId', template.publisherId))
			.collect();
		return {
			publisherId: template.publisherId,
			html: template.html,
			css: template.css,
			assetIds: assets.map((a) => a._id)
		};
	}
});

/** The checks for a stored template, with Tailwind compiled as publishing will. */
export async function checkTemplate(ctx: ActionCtx, templateId: Id<'templates'>): Promise<Check[]> {
	const source = await ctx.runQuery(internal.checks.inputs, { templateId });
	if (source === null) throw new ConvexError({ code: 'NOT_FOUND' });
	const compiled = usesTailwind(source.css)
		? await ctx.runAction(internal.tailwind.compileForPublish, {
				publisherId: source.publisherId,
				html: source.html,
				css: source.css
			})
		: null;
	return prepublishChecks({
		html: source.html,
		css: source.css,
		compiledCss: compiled?.ok ? compiled.css : null,
		tailwindProblems: compiled && !compiled.ok ? compiled.problems : [],
		assets: { origin: process.env.CONVEX_SITE_URL ?? '', ids: new Set(source.assetIds) }
	});
}

/**
 * Refuses with `CHECKS_FAILED`, listing the blocking checks, when any check blocks. Warnings
 * don't stop publishing.
 */
export function assertPublishable(checks: Check[]) {
	const blocking = checks.filter((check) => check.level === 'blocking');
	if (blocking.length) {
		throw new ConvexError({ code: 'CHECKS_FAILED', blocking: blocking.map((c) => c.title) });
	}
}

const nullableNumber = v.union(v.number(), v.null());
const checkResult = v.object({
	id: v.string(),
	level: v.union(v.literal('blocking'), v.literal('warning'), v.literal('pass')),
	title: v.string(),
	detail: v.string(),
	places: v.array(
		v.object({
			language: v.union(v.literal('html'), v.literal('css')),
			line: nullableNumber,
			from: nullableNumber,
			to: nullableNumber,
			what: v.string()
		})
	)
});

/** The checks for a template, as publishing will run them. For Phase 5's publish and tests. */
export const forTemplate = internalAction({
	args: { templateId: v.id('templates') },
	returns: v.array(checkResult),
	handler: async (ctx, { templateId }): Promise<Check[]> => await checkTemplate(ctx, templateId)
});
