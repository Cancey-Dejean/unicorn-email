// Calendar months, in UTC, for totals by month. Client-safe: no server imports.

/** A total for a month, written as `2026-12`. */
export type MonthCount = { month: string; count: number };

/** The month a time falls in. */
export const monthKey = (time: number) => new Date(time).toISOString().slice(0, 7);

/** When a month starts. */
export const monthStart = (month: string) => Date.parse(`${month}-01T00:00:00Z`);

/** The last `n` months, oldest first, ending with this one. */
export function recentMonths(n: number, now = Date.now()): string[] {
	const today = new Date(now);
	return Array.from({ length: n }, (_, i) =>
		monthKey(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - (n - 1 - i), 1))
	);
}
