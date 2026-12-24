import { minimumCohort } from '@/convex/lib/analytics';

/** A report's count, or that it's from too few people to show. */
export const countText = (n: number | null) =>
	n === null ? `Fewer than ${minimumCohort}` : n.toLocaleString('en-US');

/** A percentage, whole above 1% and to one place below; a dash when either count is hidden. */
export function rate(part: number | null, of: number | null) {
	if (part === null || of === null || of === 0) return '—';
	const percent = (part / of) * 100;
	return percent < 1 ? `${percent.toFixed(1)}%` : `${Math.round(percent)}%`;
}
