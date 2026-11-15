// Mock numbers shared by the three analytics options (issue 67). Every number is an aggregate:
// no option lists or links to a single follower. A number drawn from fewer than
// `minimumCohort` people is hidden, and so is any rate over such a group, so a small send can't
// reveal what one person did.
import { promotions, publishers } from '@/designs/mock/data';

export const publisher = publishers.alderOak;

/** Below this many people, a count or rate isn't shown. */
export const minimumCohort = 10;

export type PromotionStats = {
	id: string;
	title: string;
	sentOn: string;
	/** Copies delivered to followers' inboxes. */
	delivered: number;
	/** Followers who opened it at least once. */
	opened: number;
	/** Followers who opened it full screen. */
	expanded: number;
	/** Followers who favorited it. */
	favorited: number;
	/** Followers who unfollowed within a week of it arriving. */
	unfollowed: number;
};

export const sent: PromotionStats[] = [
	{
		id: 'autumn',
		title: promotions.autumnTable.title,
		sentOn: 'Nov 10',
		delivered: 18_412,
		opened: 9_871,
		expanded: 4_302,
		favorited: 1_128,
		unfollowed: 41
	},
	{
		id: 'workshop',
		title: 'Workshop open day: Saturday 10–4',
		sentOn: 'Oct 28',
		delivered: 18_190,
		opened: 7_544,
		expanded: 2_010,
		favorited: 389,
		unfollowed: 66
	},
	{
		id: 'walnut',
		title: 'New: the walnut side table',
		sentOn: 'Oct 14',
		delivered: 17_964,
		opened: 10_233,
		expanded: 5_890,
		favorited: 1_604,
		unfollowed: 23
	},
	{
		id: 'preview',
		title: 'Friends preview: the oak bench',
		sentOn: 'Oct 2',
		delivered: 8,
		opened: 6,
		expanded: 3,
		favorited: 2,
		unfollowed: 0
	}
];

/** Followers each week: how many there were, and how many came and went. */
export const followerWeeks = [
	{ week: 'Sep 15', followers: 17_120, gained: 310, lost: 44 },
	{ week: 'Sep 22', followers: 17_390, gained: 318, lost: 48 },
	{ week: 'Sep 29', followers: 17_612, gained: 270, lost: 48 },
	{ week: 'Oct 6', followers: 17_880, gained: 301, lost: 33 },
	{ week: 'Oct 13', followers: 18_090, gained: 262, lost: 52 },
	{ week: 'Oct 20', followers: 18_201, gained: 160, lost: 49 },
	{ week: 'Oct 27', followers: 18_240, gained: 141, lost: 102 },
	{ week: 'Nov 3', followers: 18_330, gained: 133, lost: 43 },
	{ week: 'Nov 10', followers: 18_412, gained: 129, lost: 47 }
];

export const shown = (count: number) => count >= minimumCohort;

/** A count, or "Fewer than 10" when the group is too small to show. */
export const count = (n: number) =>
	shown(n) ? n.toLocaleString('en-US') : `Fewer than ${minimumCohort}`;

/**
 * A percentage, whole above 1% and to one place below it, or a dash when either group is too
 * small to show.
 */
export function rate(part: number, of: number) {
	if (!shown(of) || !shown(part)) return '—';
	const percent = (part / of) * 100;
	return percent < 1 ? `${percent.toFixed(1)}%` : `${Math.round(percent)}%`;
}

/** The funnel's steps for a promotion, each out of the one before it. */
export const steps = (s: PromotionStats) => [
	{ label: 'Delivered', value: s.delivered, of: s.delivered },
	{ label: 'Opened', value: s.opened, of: s.delivered },
	{ label: 'Opened full screen', value: s.expanded, of: s.delivered },
	{ label: 'Favorited', value: s.favorited, of: s.delivered }
];
