/**
 * Sign in or sign up, then come back to `returnTo`. Clerk's components read `redirect_url`, the
 * same parameter `proxy.ts` sets when it sends a signed-out visitor to sign in. Only a path on
 * this site is kept, so a link can't send someone elsewhere after signing in.
 */
export function authHref(page: 'sign-in' | 'sign-up', returnTo: string) {
	if (!returnTo.startsWith('/') || returnTo.startsWith('//')) return `/${page}`;
	return `/${page}?${new URLSearchParams({ redirect_url: returnTo })}`;
}
