// Clerk's Backend API, from Convex actions only (issue 65): the session's current token, to read
// its `fva`. Needs CLERK_SECRET_KEY on the Convex deployment.

/** The claims of a fresh token for the session, or null when Clerk won't issue one. */
export async function sessionTokenClaims(sid: string): Promise<Record<string, unknown> | null> {
	const secret = process.env.CLERK_SECRET_KEY;
	if (!secret) throw new Error('CLERK_SECRET_KEY is not set on this Convex deployment.');
	const response = await fetch(
		`https://api.clerk.com/v1/sessions/${encodeURIComponent(sid)}/tokens`,
		{
			method: 'POST',
			headers: { authorization: `Bearer ${secret}`, 'content-type': 'application/json' },
			body: '{}',
			signal: AbortSignal.timeout(8000)
		}
	);
	// An ended or revoked session gets no token.
	if (!response.ok) return null;
	const { jwt } = (await response.json()) as { jwt?: string };
	const payload = jwt?.split('.')[1];
	if (!payload) return null;
	return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as Record<string, unknown>;
}
