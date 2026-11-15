'use client';

import { useAuth } from '@clerk/nextjs';
import { ConvexReactClient, useConvexAuth, useMutation } from 'convex/react';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '@/convex/_generated/api';

if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
	throw new Error(
		'NEXT_PUBLIC_CONVEX_URL is not set. Copy .env.example to .env.local and fill it in.'
	);
}

// The app's one Convex client (ADR-001). Created once per page load, not per render.
const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL);

/**
 * Tells Convex to fetch a new token now, rather than when the one it holds expires: after the
 * admin confirms it's them (issue 65), so Convex sees the fresh verification at once.
 */
const RefreshConvexAuth = createContext<() => void>(() => {});
export const useRefreshConvexAuth = () => useContext(RefreshConvexAuth);
const Refreshes = createContext(0);

/**
 * Clerk's auth with each refresh folded into `orgRole`: Convex fetches a new token whenever
 * `orgRole` changes. Nothing in this app reads `orgRole`.
 */
function useAuthWithRefresh() {
	const auth = useAuth();
	const refreshes = useContext(Refreshes);
	const orgRole = refreshes ? `${auth.orgRole ?? ''}#${refreshes}` : auth.orgRole;
	return useMemo(() => ({ ...auth, orgRole }), [auth, orgRole]);
}

/**
 * Feeds Clerk tokens to the Convex client: the session token once it is issued for Convex
 * (`aud: "convex"`), which carries `fva` for reverification, otherwise the `convex` JWT template.
 * Must render inside `<ClerkProvider>`: it reads Clerk's context.
 */
export function ConvexClerk({ children }: { children: React.ReactNode }) {
	const [refreshes, setRefreshes] = useState(0);
	const refresh = useCallback(() => setRefreshes((n) => n + 1), []);
	return (
		<RefreshConvexAuth value={refresh}>
			<Refreshes value={refreshes}>
				<ConvexProviderWithClerk client={convex} useAuth={useAuthWithRefresh}>
					<EnsureUser />
					{children}
				</ConvexProviderWithClerk>
			</Refreshes>
		</RefreshConvexAuth>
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
