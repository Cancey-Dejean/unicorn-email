// What a publisher uses of its plan, and the checks that hold it to the limits (issue 78). Every
// check does nothing while the `plans` flag is off. A refusal is `PLAN_LIMIT`, from inside the
// mutation, so what was asked for isn't half done and two at once can't both take the last one.
//
// People can always follow, whatever the plan: past the follower limit it's the next send that
// waits. What was already scheduled still goes out.
import { ConvexError } from 'convex/values';
import { internal } from '../_generated/api';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { isEnabled } from '../featureFlags';
import { followerCount } from './followers';
import {
	isLarger,
	monthOf,
	nextMonth,
	planAt,
	plans,
	usageState,
	type PlanKind,
	type PlanLimit
} from './plans';

type Ctx = QueryCtx | MutationCtx;

/** A send counts unless it was called off or refused before anyone got it. */
const counts = (c: Doc<'campaigns'>) =>
	(c.status !== 'canceled' && c.status !== 'rejected') || c.delivered > 0;

/** The publisher's sends in the month `at` is in, scheduled and waiting ones too. */
export async function sendsIn(ctx: Ctx, publisherId: Id<'publishers'>, at: number) {
	const sends = await ctx.db
		.query('campaigns')
		.withIndex('by_publisher_started', (q) =>
			q.eq('publisherId', publisherId).gte('startedAt', monthOf(at)).lt('startedAt', nextMonth(at))
		)
		.collect();
	return sends.filter(counts).length;
}

/** The most sends already scheduled for any one month from `from` on. */
export async function mostScheduled(ctx: Ctx, publisherId: Id<'publishers'>, from: number) {
	const months = new Map<number, number>();
	const sends = ctx.db
		.query('campaigns')
		.withIndex('by_publisher_started', (q) =>
			q.eq('publisherId', publisherId).gte('startedAt', from)
		);
	for await (const send of sends) {
		if (!counts(send)) continue;
		const month = monthOf(send.startedAt);
		months.set(month, (months.get(month) ?? 0) + 1);
	}
	return Math.max(0, ...months.values());
}

/** The team's seats: its members, and the invites still waiting, which each hold one. */
export async function seatsOf(ctx: Ctx, publisherId: Id<'publishers'>, now: number) {
	const members = await ctx.db
		.query('publisherMemberships')
		.withIndex('by_publisher_user', (q) => q.eq('publisherId', publisherId))
		.collect();
	const invites = await ctx.db
		.query('publisherInvites')
		.withIndex('by_publisher_status', (q) =>
			q.eq('publisherId', publisherId).eq('status', 'waiting')
		)
		.collect();
	return {
		members: members.length,
		// One past its 14 days can't be accepted until it's emailed again.
		invites: invites.filter((i) => i.expiresAt > now).length
	};
}

const refuse = (data: PlanLimit) => new ConvexError(data);

/**
 * Why a new send for `at` would be refused, or null: more followers than the plan holds, or that
 * month's sends used up.
 */
export async function sendLimit(
	ctx: Ctx,
	publisher: Doc<'publishers'>,
	at: number
): Promise<PlanLimit | null> {
	if (!(await isEnabled(ctx, 'plans'))) return null;
	const plan = planAt(publisher, at);
	const { limits } = plans[plan];
	const code = 'PLAN_LIMIT';
	const followers = await followerCount(ctx, publisher._id);
	if (followers > limits.followers) {
		return { code, kind: 'followers', plan, limit: limits.followers, used: followers };
	}
	const sends = await sendsIn(ctx, publisher._id, at);
	if (sends < limits.sends) return null;
	return { code, kind: 'sends', plan, limit: limits.sends, used: sends, month: monthOf(at) };
}

/** Refuses a new send for `at`, or one moved there from another month, as `sendLimit` says. */
export async function checkSend(ctx: MutationCtx, publisher: Doc<'publishers'>, at: number) {
	if (!(await isEnabled(ctx, 'plans'))) return;
	const limit = await sendLimit(ctx, publisher, at);
	if (limit) throw refuse(limit);
	await tellNear(ctx, publisher, 'sends', (await sendsIn(ctx, publisher._id, at)) + 1, at);
}

/**
 * Refuses an invite when every seat is taken. While a smaller plan is waiting to start, its seats
 * are what counts, so nobody is invited who wouldn't have one.
 */
export async function checkSeat(ctx: MutationCtx, publisher: Doc<'publishers'>, now: number) {
	if (!(await isEnabled(ctx, 'plans'))) return;
	const next = publisher.nextPlan?.plan;
	const current = planAt(publisher, now);
	const plan = next && isLarger(current, next) ? next : current;
	const limit = plans[plan].limits.seats;
	const { members, invites } = await seatsOf(ctx, publisher._id, now);
	const seats = members + invites;
	if (seats >= limit) {
		throw refuse({ code: 'PLAN_LIMIT', kind: 'seats', plan, limit, used: seats });
	}
	await tellNear(ctx, publisher, 'seats', seats + 1, now);
}

/** Call after someone new followed. It never stops them: it only tells the owner. */
export async function followed(ctx: MutationCtx, publisher: Doc<'publishers'>) {
	if (!(await isEnabled(ctx, 'plans'))) return;
	const followers = await followerCount(ctx, publisher._id);
	await tellNear(ctx, publisher, 'followers', followers, Date.now());
}

/**
 * Emails the owner once four fifths of a limit is used: once a month for sends, and once for each
 * plan's own limit for the others.
 */
async function tellNear(
	ctx: MutationCtx,
	publisher: Doc<'publishers'>,
	kind: PlanKind,
	used: number,
	at: number
) {
	const plan = planAt(publisher, at);
	const limit = plans[plan].limits[kind];
	if (usageState(used, limit) === 'ok') return;
	const about = kind === 'sends' ? monthOf(at) : limit;
	if (publisher.toldNear?.[kind] === about) return;
	await ctx.db.patch(publisher._id, { toldNear: { ...publisher.toldNear, [kind]: about } });
	await ctx.scheduler.runAfter(0, internal.planEmails.nearLimit, {
		publisherId: publisher._id,
		kind,
		plan,
		used,
		about
	});
}
