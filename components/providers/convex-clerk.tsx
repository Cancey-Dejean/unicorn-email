'use client';

import { useAuth } from '@clerk/nextjs';
import { ConvexReactClient, useConvexAuth, useMutation } from 'convex/react';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { useEffect } from 'react';
import { api } from '@/convex/_generated/api';

if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
	throw new Error(
		'NEXT_PUBLIC_CONVEX_URL is not set. Copy .env.example to .env.local and fill it in.'
	);
}

// The app's one Convex client (ADR-001). Created once per page load, not per render.
const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL);

/**
 * Feeds Clerk session tokens (JWT template `convex`) to the Convex client. Must render inside
 * `<ClerkProvider>`: it reads Clerk's context.
 */
export function ConvexClerk({ children }: { children: React.ReactNode }) {
	return (
		<ConvexProviderWithClerk client={convex} useAuth={useAuth}>
			<EnsureUser />
			{children}
		</ConvexProviderWithClerk>
	);
}

/**
 * Makes sure the signed-in user has a `users` row as soon as Convex accepts their token, in
 * case the Clerk webhook hasn't arrived yet (issue 32).
 */
function EnsureUser() {
	const { isAuthenticated } = useConvexAuth();
	const ensureUser = useMutation(api.users.ensureUser);
	useEffect(() => {
		if (!isAuthenticated) return;
		ensureUser({}).catch((error: unknown) => {
			console.error('Could not create the Convex user', error);
		});
	}, [isAuthenticated, ensureUser]);
	return null;
}
