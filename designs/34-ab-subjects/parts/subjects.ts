// Mock numbers shared by the three A/B subject options (issue 79). A test compares totals: how
// many got each subject and how many of them opened. Who gets which is random, never based on
// what someone opened before, and nobody sees who opened.
import { promotions } from '@/designs/mock/data';
import { formatCount, studioPublisher } from '@/designs/mock/studio';

export const publisher = studioPublisher;
export const promotion = promotions.autumnTable;
export const audience = publisher.followers;

/** Fewer than this on a subject and chance decides more than the words do. */
export const minimumEach = 100;

export const maxSubject = 120;
export const letters = ['A', 'B', 'C'] as const;

export const subjects = [
	promotion.title,
	'Solid oak, made to order, and 20% off',
	'Six new pieces for a longer table'
];

export type Result = { subject: string; delivered: number; opened: number };

export const rateOf = (r: Result) => r.opened / r.delivered;
export const percent = (part: number) => `${Math.round(part * 100)}%`;
export const people = (count: number) => formatCount(count);

/**
 * The subject opened most, and whether that's more than chance: a gap this size would turn up
 * less than one time in twenty between two subjects that are really as good as each other.
 */
export function verdict(results: Result[]) {
	const [first, second] = results
		.map((_, index) => index)
		.toSorted((a, b) => rateOf(results[b]) - rateOf(results[a]));
	const [a, b] = [results[first], results[second]];
	const both = (a.opened + b.opened) / (a.delivered + b.delivered);
	const spread = Math.sqrt(both * (1 - both) * (1 / a.delivered + 1 / b.delivered));
	return { best: first, clear: (rateOf(a) - rateOf(b)) / spread >= 1.96 };
}

/** Why these subjects can't be tested yet, or null. */
export function problemWith(list: string[]) {
	const said = list.map((subject) => subject.trim().toLowerCase());
	const empty = said.indexOf('');
	if (empty >= 0) return `Write subject ${letters[empty]} to continue.`;
	return new Set(said).size < said.length ? 'Two of the subjects are the same.' : null;
}
