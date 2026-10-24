'use client';

import { useAuth } from '@clerk/nextjs';
import { ConvexReactClient } from 'convex/react';
import { ConvexProviderWithClerk } from 'convex/react-clerk';

// The app's one Convex client (ADR-001). Created once per page load, not per render.
const convex = process.env.NEXT_PUBLIC_CONVEX_URL
	? new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL)
	: null;

/**
 * Feeds Clerk session tokens (JWT template `convex`) to the Convex client. Must render inside
 * `<ClerkProvider>`: it reads Clerk's context.
 */
export function ConvexClerk({ children }: { children: React.ReactNode }) {
	if (convex === null) return children;
	return (
		<ConvexProviderWithClerk client={convex} useAuth={useAuth}>
			{children}
		</ConvexProviderWithClerk>
	);
}
