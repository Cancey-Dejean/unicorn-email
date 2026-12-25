import { ConvexError } from 'convex/values';
import type { MutationCtx } from '../_generated/server';

// Rate limits for actions that leave no rows to count (issue 56): each is refused like
// `campaigns.publish`, with `RATE_LIMITED`, the limit, and when it is allowed again. Publishing
// and test sends count their own campaigns and deliveries instead, in `convex/campaigns.ts`.

const hour = 60 * 60_000;

/**
 * How many of each are allowed in `window`. They come back gradually, one every `window / limit`,
 * so a burst is allowed and steady use within the limit is never refused. The editor keeps a
 * refused autosave's edits and tries again, so reaching that limit only slows saving down.
 */
export const rateLimits = {
	/** Per member. */
	autosave: { limit: 1200, window: hour },
	/** Interactive previews written, unchanged ones not counted (issue 77). Per member. */
	preview: { limit: 1200, window: hour },
	/** Named saves and restores, which each add a revision. Per member. */
	saveVersion: { limit: 120, window: hour },
	/** New templates, copies and promotions. Per member. */
	createTemplate: { limit: 60, window: hour },
	/** Tailwind compiles that aren't already cached. Per publisher. */
	compile: { limit: 100, window: hour },
	/** Updates to sent promotions (design 37). Per publisher. */
	updatePromotion: { limit: 60, window: hour },
	/** Upload URLs, so uploads whether or not they are registered. Per publisher. */
	upload: { limit: 100, window: hour },
	/** New follows, so following and unfollowing in a loop too. Unfollowing is never limited. */
	follow: { limit: 60, window: hour },
	/** New topics (issue 79). Per publisher. */
	topic: { limit: 60, window: hour },
	/** New series (issue 79). Per publisher. */
	series: { limit: 20, window: hour },
	/** Publisher applications. Per person. */
	apply: { limit: 5, window: hour },
	/** New reports. Per subscriber. */
	report: { limit: 20, window: hour },
	/** Team invites emailed, first or again. Per publisher. */
	teamInvite: { limit: 30, window: hour },
	/** Looking for a verification record, which reaches out to DNS and the website. Per publisher. */
	verificationCheck: { limit: 30, window: hour }
} as const;

export type RateLimitedAction = keyof typeof rateLimits;

/**
 * Counts one `action` by `subject`, a user or a publisher, or refuses with `RATE_LIMITED`. One row
 * per action and subject holds when its allowance is next back to full, so checking reads and
 * writes one small document however often it is called. A refusal aborts the mutation, so it
 * writes nothing and doesn't count.
 */
export async function spendRate(ctx: MutationCtx, action: RateLimitedAction, subject: string) {
	const { limit, window } = rateLimits[action];
	const key = `${action}:${subject}`;
	const now = Date.now();
	const row = await ctx.db
		.query('rateLimits')
		.withIndex('by_key', (q) => q.eq('key', key))
		.unique();
	const fullAt = Math.max(row?.fullAt ?? now, now) + window / limit;
	if (fullAt - now > window) {
		throw new ConvexError({ code: 'RATE_LIMITED', action, limit, retryAt: fullAt - window });
	}
	if (row) await ctx.db.patch(row._id, { fullAt });
	else await ctx.db.insert('rateLimits', { key, fullAt });
}
