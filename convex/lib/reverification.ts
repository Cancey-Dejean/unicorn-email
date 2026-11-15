// Reverification (issue 65): privileged admin actions need the admin to have proved it's them
// recently, not only to be signed in. Clerk's `fva` claim says how many minutes ago the first and
// the second factor were last verified (-1 when there is no second factor). Convex drops array
// claims, so the server asks Clerk's Backend API for the session's current token and reads it
// there (`admin.reverify`). Client-safe: no server imports.

/** How recently the admin must have verified, in minutes. */
export const reverifyAfterMinutes = 10;

/** What Clerk's reverification prompt is asked for when the check fails. */
export const reverificationLevel = 'first_factor' as const;

/** Minutes since the most recent factor verification in `fva`, or null when there is none. */
export function minutesSinceVerified(fva: unknown): number | null {
	if (!Array.isArray(fva) || fva.length !== 2) return null;
	const ages = fva.filter(
		(m): m is number => typeof m === 'number' && Number.isFinite(m) && m >= 0
	);
	return ages.length ? Math.min(...ages) : null;
}

/** Whether `fva` says a factor was verified within `reverifyAfterMinutes`. */
export function verifiedRecently(fva: unknown): boolean {
	const minutes = minutesSinceVerified(fva);
	return minutes !== null && minutes <= reverifyAfterMinutes;
}
