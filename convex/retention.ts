// The retention clean-up (issue 80, docs/retention.md). Once a day it deletes operational rows
// that no longer do anything: rate limits whose allowance is full again, reverifications too
// old to count, studio previews nobody has looked at for a week, and Tailwind builds cached for
// more than 30 days. Nothing a person wrote or received is deleted here: promotions, inboxes,
// consent and audit records stay, as docs/retention.md says.
//
// Each run deletes at most `purgeBatch` rows of each kind and schedules itself again while any
// kind had more, so a backlog never makes one transaction too large.
import { internal } from './_generated/api';
import type { MutationCtx } from './_generated/server';
import { internalMutation } from './_generated/server';
import { reverifyAfterMinutes } from './lib/reverification';

const day = 24 * 60 * 60_000;

/** Rows of each kind deleted per run. */
export const purgeBatch = 500;

/** How long each kind is kept past the point it stops doing anything. */
export const keep = {
	/** A confirmation counts for `reverifyAfterMinutes`; kept a day, for support questions. */
	adminReverifications: reverifyAfterMinutes * 60_000 + day,
	/** A preview link lasts ten minutes; the studio prepares the row again when it opens. */
	interactivePreviews: 7 * day,
	/** A cache: a miss compiles again, which counts against the publisher's compile limit. */
	tailwindBuilds: 30 * day
} as const;

type Purge = (ctx: MutationCtx, now: number) => Promise<number>;

const purges: Record<string, Purge> = {
	async rateLimits(ctx, now) {
		const rows = await ctx.db
			.query('rateLimits')
			.withIndex('by_full_at', (q) => q.lte('fullAt', now))
			.take(purgeBatch);
		for (const row of rows) await ctx.db.delete(row._id);
		return rows.length;
	},
	async adminReverifications(ctx, now) {
		const rows = await ctx.db
			.query('adminReverifications')
			.withIndex('by_verified_at', (q) => q.lt('verifiedAt', now - keep.adminReverifications))
			.take(purgeBatch);
		for (const row of rows) await ctx.db.delete(row._id);
		return rows.length;
	},
	async interactivePreviews(ctx, now) {
		const rows = await ctx.db
			.query('interactivePreviews')
			.withIndex('by_updated_at', (q) => q.lt('updatedAt', now - keep.interactivePreviews))
			.take(purgeBatch);
		for (const row of rows) await ctx.db.delete(row._id);
		return rows.length;
	},
	async tailwindBuilds(ctx, now) {
		const rows = await ctx.db
			.query('tailwindBuilds')
			.withIndex('by_creation_time', (q) => q.lt('_creationTime', now - keep.tailwindBuilds))
			.take(purgeBatch);
		for (const row of rows) await ctx.db.delete(row._id);
		return rows.length;
	}
};

export const purge = internalMutation({
	args: {},
	handler: async (ctx) => {
		const now = Date.now();
		let more = false;
		const deleted: Record<string, number> = {};
		for (const [kind, run] of Object.entries(purges)) {
			deleted[kind] = await run(ctx, now);
			if (deleted[kind] === purgeBatch) more = true;
		}
		if (Object.values(deleted).some((n) => n > 0)) {
			console.log(`Retention clean-up deleted ${JSON.stringify(deleted)}`);
		}
		if (more) await ctx.scheduler.runAfter(0, internal.retention.purge, {});
		return deleted;
	}
});
