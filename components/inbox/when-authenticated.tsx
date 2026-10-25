'use client';

import { useConvexAuth } from 'convex/react';

/**
 * Renders `children` once Convex has the caller's Clerk token, `fallback` until then. Inbox
 * queries need the caller's identity; run before the token arrives, they would fail.
 */
export function WhenAuthenticated({
	children,
	fallback
}: {
	children: React.ReactNode;
	fallback: React.ReactNode;
}) {
	const { isAuthenticated } = useConvexAuth();
	return isAuthenticated ? children : fallback;
}
