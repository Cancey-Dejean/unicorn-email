// A plan's limits in words (issue 78), for the Plan page, the Publish panel and the Team page.
import { ConvexError } from 'convex/values';
import { plans, type Held, type PlanKind, type PlanLimit } from '@/convex/lib/plans';
import { formatCount } from '@/lib/studio';

// Months are counted in UTC, so they are named in it too.
const inUtc = (options: Intl.DateTimeFormatOptions) =>
	new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options });
const monthFormat = inUtc({ month: 'long' });
const dayFormat = inUtc({ month: 'long', day: 'numeric' });

/** "January", of a time. */
export const monthName = (at: number) => monthFormat.format(at);
/** "January 1", of the time a month starts. */
export const startLabel = (at: number) => dayFormat.format(at);

export const price = (monthly: number) => `$${formatCount(monthly)}`;

/** `error`'s plan limit, when that is what refused something. */
export function planLimitOf(error: unknown): PlanLimit | null {
	if (!(error instanceof ConvexError)) return null;
	const data = error.data as Partial<PlanLimit>;
	return data.code === 'PLAN_LIMIT' ? (data as PlanLimit) : null;
}

/** What ran out, as one sentence without its full stop. */
export function limitReached({ kind, plan, limit, used, month }: PlanLimit) {
	const { name } = plans[plan];
	if (kind === 'followers') {
		return `You have ${formatCount(used)} followers, and ${name} covers ${formatCount(limit)}`;
	}
	if (kind === 'sends') return `You’ve used all ${limit} sends for ${monthName(month!)}`;
	return limit === 1
		? `${name} has one seat, the owner’s`
		: `All ${limit} seats on ${name} are taken, counting invites waiting`;
}

/** What the publisher has that a plan can't hold, as one sentence. */
export function whyTooSmall(kinds: PlanKind[], held: Held) {
	const has: Record<PlanKind, string> = {
		followers: `${formatCount(held.followers)} followers`,
		sends: `${held.scheduled} sends scheduled for one month`,
		seats: `${held.seats} seats in use`
	};
	return `You have ${new Intl.ListFormat('en').format(kinds.map((kind) => has[kind]))}.`;
}
