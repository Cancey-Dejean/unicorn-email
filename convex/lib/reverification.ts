// Reverification (issue 65): privileged admin actions need the admin to have proved it's them
// recently, not only to be signed in. Clerk's session token carries `fva`, the minutes since the
// first and the second factor were last verified (-1 when there is no second factor). Convex sees
// it once the session token is the one it receives (`aud: "convex"`; see docs/adr/001-clerk-convex-auth.md). Shared by
// the server's check and the browser, which uses it to tell a stale Convex token from a stale
// verification. Client-safe: no server imports.

/** How recently the admin must have verified, in minutes. */
export const reverifyAfterMinutes = 10;

/** What Clerk's reverification prompt is asked for when the check fails. */
export const reverificationLevel = 'first_factor' as const;

/** Whether `fva` says a factor was verified within `reverifyAfterMinutes`. */
export function verifiedRecently(fva: unknown): boolean {
	if (!Array.isArray(fva) || fva.length !== 2) return false;
	return fva.some(
		(minutes) => typeof minutes === 'number' && minutes >= 0 && minutes <= reverifyAfterMinutes
	);
}
