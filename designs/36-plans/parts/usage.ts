// What Alder & Oak has used so far in October 2026, and how amounts are written. Every price and
// limit in this group is a placeholder: the real ones are the product owner's to set.
import { formatCount } from '@/designs/mock/studio';

export { formatCount };

export const owner = 'Maya Lindqvist';

/** Today is October 12, 2026. Sends are counted by calendar month. */
export const resets = 'November 1';
const daysInMonth = 31;
const daysLeft = 20;

export const used = {
	followers: 18400,
	sends: 10,
	/** Four people and one invite waiting: an invite holds its seat. */
	seats: 5
};

export const kinds = ['followers', 'sends', 'seats'] as const;
export type Kind = (typeof kinds)[number];
export type Limits = Record<Kind, number>;

export const kindInfo: Record<Kind, { label: string; what: string }> = {
	followers: { label: 'Followers', what: 'Everyone who follows you now.' },
	sends: {
		label: 'Sends this month',
		what: `One send is one promotion to your followers. Test sends don’t count. Starts again ${resets}.`
	},
	seats: { label: 'Team seats', what: 'Four people and one waiting invite.' }
};

export const price = (amount: number) =>
	amount % 1 === 0 ? `$${formatCount(amount)}` : `$${amount.toFixed(2)}`;

/** The part of a monthly amount that falls in the rest of this month. */
export const restOfMonth = (monthly: number) =>
	Math.round(((monthly * daysLeft) / daysInMonth) * 100) / 100;

export type State = 'ok' | 'near' | 'full';
export const stateOf = (count: number, limit: number): State =>
	count >= limit ? 'full' : count >= limit * 0.8 ? 'near' : 'ok';
