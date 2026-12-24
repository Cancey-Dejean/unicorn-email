import { ConvexError, v } from 'convex/values';
import type { Id } from './_generated/dataModel';
import {
	internalMutation,
	internalQuery,
	mutation,
	query,
	type MutationCtx,
	type QueryCtx
} from './_generated/server';
import { isEnabled } from './featureFlags';
import { requirePublisherMember } from './lib/auth';
import { followerCount } from './lib/followers';
import { isLarger, nextMonth, planAt, tooSmallFor } from './lib/plans';
import { mostScheduled, seatsOf, sendsIn } from './lib/planUsage';
import { planId } from './schema';

// Plans (issue 78, design 36 option 1): what a publisher uses, and moving to a smaller plan. The
// whole team sees usage; only the owner changes the plan. The limits are held in
// `lib/planUsage.ts`, where publishing and inviting happen.
//
// No payment service is connected yet, so nobody can move up in the app: that would give away a
// paid plan. `set` does it from the command line, and is what a payment webhook would call.

type Ctx = QueryCtx | MutationCtx;

/** Everything a smaller plan would have to hold from `from` on. */
async function heldBy(ctx: Ctx, publisherId: Id<'publishers'>, now: number, from: number) {
	const { members, invites } = await seatsOf(ctx, publisherId, now);
	return {
		followers: await followerCount(ctx, publisherId),
		seats: members + invites,
		scheduled: await mostScheduled(ctx, publisherId, from)
	};
}

async function ownerOf(ctx: Ctx, publisherId: Id<'publishers'>) {
	const members = await ctx.db
		.query('publisherMemberships')
		.withIndex('by_publisher_user', (q) => q.eq('publisherId', publisherId))
		.collect();
	const owner = members.find((m) => m.role === 'owner');
	return owner ? await ctx.db.get(owner.userId) : null;
}

/** The Plan page: the plan and what is used of it. Null while plans are switched off. */
export const usage = query({
	args: { publisherId: v.id('publishers') },
	returns: v.union(
		v.null(),
		v.object({
			plan: planId,
			/** A smaller plan already chosen, and when it starts. */
			next: v.union(v.null(), v.object({ plan: planId, at: v.number() })),
			followers: v.number(),
			/** This calendar month's, scheduled ones too. */
			sends: v.number(),
			members: v.number(),
			invites: v.number(),
			/** The most sends already scheduled for any one coming month. */
			scheduled: v.number(),
			/** When sends count from none again, and when a smaller plan would start. */
			resetsAt: v.number(),
			youOwn: v.boolean(),
			ownerName: v.union(v.string(), v.null())
		})
	),
	handler: async (ctx, { publisherId }) => {
		const { membership } = await requirePublisherMember(ctx, publisherId);
		if (!(await isEnabled(ctx, 'plans'))) return null;
		const now = Date.now();
		const resetsAt = nextMonth(now);
		const publisher = (await ctx.db.get(publisherId))!;
		const { nextPlan } = publisher;
		return {
			plan: planAt(publisher, now),
			next: nextPlan && nextPlan.at > now ? nextPlan : null,
			followers: await followerCount(ctx, publisherId),
			sends: await sendsIn(ctx, publisherId, now),
			...(await seatsOf(ctx, publisherId, now)),
			scheduled: await mostScheduled(ctx, publisherId, resetsAt),
			resetsAt,
			youOwn: membership.role === 'owner',
			ownerName: (await ownerOf(ctx, publisherId))?.name ?? null
		};
	}
});

/** The publisher, for its owner, while plans are switched on. */
async function ownPublisher(ctx: MutationCtx, publisherId: Id<'publishers'>) {
	if (!(await isEnabled(ctx, 'plans'))) throw new ConvexError({ code: 'NOT_AVAILABLE' });
	return (await ctx.db.get(publisherId))!;
}

/**
 * Moves to a smaller plan when the month ends; until then nothing changes. Owner only. Refuses
 * with `TOO_SMALL` when it can't hold what the publisher has now, and `NOT_SMALLER` for any other
 * plan, since moving up takes a payment.
 */
export const moveDown = mutation({
	args: { publisherId: v.id('publishers'), plan: planId },
	returns: v.null(),
	handler: async (ctx, { publisherId, plan }) => {
		await requirePublisherMember(ctx, publisherId, ['owner']);
		const publisher = await ownPublisher(ctx, publisherId);
		const now = Date.now();
		const current = planAt(publisher, now);
		if (!isLarger(current, plan)) throw new ConvexError({ code: 'NOT_SMALLER' });
		const at = nextMonth(now);
		const kinds = tooSmallFor(plan, await heldBy(ctx, publisherId, now, at));
		if (kinds.length > 0) throw new ConvexError({ code: 'TOO_SMALL', kinds });
		await ctx.db.patch(publisherId, { plan: current, nextPlan: { plan, at } });
		return null;
	}
});

/** Keeps the plan, when a smaller one was to start. Owner only. */
export const stay = mutation({
	args: { publisherId: v.id('publishers') },
	returns: v.null(),
	handler: async (ctx, { publisherId }) => {
		await requirePublisherMember(ctx, publisherId, ['owner']);
		const publisher = await ownPublisher(ctx, publisherId);
		// One that has started is the plan now, so there is nothing to call off.
		await ctx.db.patch(publisherId, {
			plan: planAt(publisher, Date.now()),
			nextPlan: undefined
		});
		return null;
	}
});

/**
 * Puts a publisher on a plan at once, from the command line only, whatever it uses:
 * `bunx convex run plans:set '{"slug": "alder-oak", "plan": "studio"}'` (add `--prod` for
 * production).
 */
export const set = internalMutation({
	args: { slug: v.string(), plan: planId },
	returns: v.null(),
	handler: async (ctx, { slug, plan }) => {
		const publisher = await ctx.db
			.query('publishers')
			.withIndex('by_slug', (q) => q.eq('slug', slug))
			.unique();
		if (publisher === null) throw new ConvexError({ code: 'NOT_FOUND' });
		await ctx.db.patch(publisher._id, { plan, nextPlan: undefined });
		return null;
	}
});

/** Who the "almost used up" email goes to, or null when there's no longer anyone to tell. */
export const forEmail = internalQuery({
	args: { publisherId: v.id('publishers') },
	returns: v.union(v.null(), v.object({ to: v.string(), publisherName: v.string() })),
	handler: async (ctx, { publisherId }) => {
		if (!(await isEnabled(ctx, 'plans'))) return null;
		const publisher = await ctx.db.get(publisherId);
		const to = (await ownerOf(ctx, publisherId))?.email;
		if (!to || publisher?.status !== 'approved') return null;
		return { to, publisherName: publisher.name };
	}
});
