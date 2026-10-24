import { auth } from '@clerk/nextjs/server';
import { fetchQuery } from 'convex/nextjs';
import { api } from '@/convex/_generated/api';

export type Access = { superAdmin: boolean; publisherMember: boolean };

/** Where `/` sends a signed-in user: the most specific area they may open. */
export function landingPath(access: Access) {
	if (access.superAdmin) return '/admin';
	if (access.publisherMember) return '/studio';
	return '/inbox';
}

/**
 * What the signed-in caller may open, from Convex (`users.access`), never from the Clerk token.
 * Reads the request, so call it behind a `<Suspense>` boundary. Signed-out callers are sent to
 * sign in and come back afterwards.
 */
export async function getAccess(): Promise<Access> {
	const { userId, getToken, redirectToSignIn } = await auth();
	if (!userId) return redirectToSignIn();
	return await accessFor(await getToken({ template: 'convex' }));
}

/** `users.access` for the holder of this Clerk session token (JWT template `convex`). */
export async function accessFor(token: string | null): Promise<Access> {
	return await fetchQuery(api.users.access, {}, { token: token ?? undefined });
}
