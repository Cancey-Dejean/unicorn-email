import { v, type Infer } from 'convex/values';
import { internalMutation, internalQuery, query, type QueryCtx } from './_generated/server';
import { requireIdentity } from './lib/auth';
import { featureFlagName } from './schema';

export type FeatureFlagName = Infer<typeof featureFlagName>;

/** Whether a flag is on. A flag with no row is off. */
export async function isEnabled(ctx: QueryCtx, name: FeatureFlagName) {
	const flag = await ctx.db
		.query('featureFlags')
		.withIndex('by_name', (q) => q.eq('name', name))
		.unique();
	return flag?.enabled ?? false;
}

/**
 * Turns a flag on or off, from the command line only:
 * `bunx convex run featureFlags:set '{"name": "contentOrigin", "enabled": false}'` (add `--prod`
 * for production). Queries that read it re-run at once for everyone, so no deploy is needed.
 */
export const set = internalMutation({
	args: { name: featureFlagName, enabled: v.boolean() },
	returns: v.null(),
	handler: async (ctx, { name, enabled }) => {
		const flag = await ctx.db
			.query('featureFlags')
			.withIndex('by_name', (q) => q.eq('name', name))
			.unique();
		if (flag) await ctx.db.patch(flag._id, { enabled });
		else await ctx.db.insert('featureFlags', { name, enabled });
		return null;
	}
});

/** Whether a flag is on, for HTTP actions, which can't read the database themselves. */
export const enabled = internalQuery({
	args: { name: featureFlagName },
	returns: v.boolean(),
	handler: (ctx, { name }) => isEnabled(ctx, name)
});

/**
 * Whether the studio offers interactive promotions (issue 77): its components panel shows only
 * while the `interactivePromotions` flag is on. Any signed-in member may ask; the flag is no
 * secret, and the mutations check it again.
 */
export const interactiveStudio = query({
	args: {},
	returns: v.boolean(),
	handler: async (ctx) => {
		await requireIdentity(ctx);
		return await isEnabled(ctx, 'interactivePromotions');
	}
});
