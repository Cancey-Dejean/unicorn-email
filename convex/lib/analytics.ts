// Analytics (issue 67, design 19 option 2): totals only. Client-safe: no server imports.

/** Below this many people, a count isn't shown: the server returns null in its place. */
export const minimumCohort = 10;

/** An unfollow within this long of a promotion arriving counts against it. */
export const unfollowWindowMs = 7 * 24 * 60 * 60 * 1000;

/**
 * When opens, full-screen opens, favorites and unfollows started being counted. A promotion
 * delivered before then has those numbers only from then on.
 */
export const analyticsSince = Date.UTC(2026, 10, 16);

/** A count fit to show, or null when it's from fewer than `minimumCohort` people. */
export const shownCount = (n: number) => (n >= minimumCohort ? n : null);
