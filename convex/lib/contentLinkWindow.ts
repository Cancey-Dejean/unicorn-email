// The hour content links are issued for (issue 61). Its own module so the app's client code can
// share it without importing anything that runs only in Convex.

/** Links are issued per hour, so one link serves every view in that hour and can be cached. */
export const contentLinkWindowMs = 60 * 60 * 1000;

/** The current window on this clock, as the content-link queries take it. */
export function linkWindowNow() {
	return Math.floor(Date.now() / contentLinkWindowMs);
}
