// Plans and what each allows (issue 78, design 36 option 1), shared by the server's checks, the
// Plan page and the emails. The prices and limits are placeholders until the product owner sets
// the real ones; nothing is limited while the `plans` flag is off.

export const planIds = ['starter', 'studio', 'brand'] as const;
export type PlanId = (typeof planIds)[number];

/** What a plan limits: active followers, sends in a calendar month, and people on the team. */
export const planKinds = ['followers', 'sends', 'seats'] as const;
export type PlanKind = (typeof planKinds)[number];

export type Plan = {
	name: string;
	for: string;
	/** US dollars a month. */
	monthly: number;
	limits: Record<PlanKind, number>;
};

/** Smallest first. */
export const plans: Record<PlanId, Plan> = {
	starter: {
		name: 'Starter',
		for: 'Trying it out',
		monthly: 0,
		limits: { followers: 1000, sends: 4, seats: 1 }
	},
	studio: {
		name: 'Studio',
		for: 'A brand that writes every week',
		monthly: 29,
		limits: { followers: 25_000, sends: 12, seats: 5 }
	},
	brand: {
		name: 'Brand',
		for: 'A team with a large following',
		monthly: 99,
		limits: { followers: 100_000, sends: 40, seats: 15 }
	}
};

/** The plan of a publisher that never chose one. */
export const firstPlan: PlanId = 'starter';

export const isLarger = (a: PlanId, b: PlanId) => planIds.indexOf(a) > planIds.indexOf(b);

/** The smallest plan above `from` whose limit of `kind` holds `count`, if there is one. */
export const planFor = (from: PlanId, kind: PlanKind, count: number) =>
	planIds.find((id) => isLarger(id, from) && plans[id].limits[kind] >= count);

/** What a publisher chose: its plan, and a smaller one that takes over at `at`. */
export type PlanChoice = { plan?: PlanId; nextPlan?: { plan: PlanId; at: number } };

/** The plan in effect at a time. */
export const planAt = ({ plan, nextPlan }: PlanChoice, at: number): PlanId =>
	nextPlan && at >= nextPlan.at ? nextPlan.plan : (plan ?? firstPlan);

/** The start of the calendar month `at` is in. Months are UTC, as a publisher has no time zone. */
export function monthOf(at: number) {
	const date = new Date(at);
	return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
}

/** When the month after the one `at` is in starts, and sends count from none again. */
export function nextMonth(at: number) {
	const date = new Date(at);
	return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
}

/** Four fifths used is when the owner is told, and the meter turns amber. */
const near = 0.8;
export const usageState = (count: number, limit: number): 'ok' | 'near' | 'full' =>
	count >= limit ? 'full' : count >= limit * near ? 'near' : 'ok';

/** What a publisher has now that a smaller plan must hold. */
export type Held = {
	followers: number;
	/** Members, and invites still waiting. */
	seats: number;
	/** The most sends already scheduled for any one coming month. */
	scheduled: number;
};

/** What a plan is too small for, of what the publisher has now. Empty when it fits. */
export function tooSmallFor(plan: PlanId, held: Held): PlanKind[] {
	const { limits } = plans[plan];
	const counts = { followers: held.followers, sends: held.scheduled, seats: held.seats };
	return planKinds.filter((kind) => counts[kind] > limits[kind]);
}

/** The data of a `PLAN_LIMIT` refusal. Nothing was sent, invited or charged. */
export type PlanLimit = {
	code: 'PLAN_LIMIT';
	kind: PlanKind;
	plan: PlanId;
	limit: number;
	/** How many there are now. */
	used: number;
	/** The start of the month that is full, for sends. */
	month?: number;
};
