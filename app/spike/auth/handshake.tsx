'use client';

import { SignInButton, SignOutButton, useAuth } from '@clerk/nextjs';
import { useConvexAuth, useQuery } from 'convex/react';
import { Button } from '@/components/ui/button';
import { api } from '@/convex/_generated/api';

export function Handshake() {
	const clerk = useAuth();
	const convex = useConvexAuth();
	const identity = useQuery(api.whoami.get, convex.isAuthenticated ? {} : 'skip');

	return (
		<>
			<dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
				<dt className="text-muted-foreground">Clerk</dt>
				<dd>
					{!clerk.isLoaded
						? 'Loading'
						: clerk.userId
							? `Signed in as ${clerk.userId}`
							: 'Signed out'}
				</dd>
				<dt className="text-muted-foreground">Convex</dt>
				<dd>
					{convex.isLoading ? 'Checking' : convex.isAuthenticated ? 'Token accepted' : 'No token'}
				</dd>
			</dl>

			{clerk.isLoaded && !clerk.userId ? (
				<SignInButton>
					<Button>Sign in</Button>
				</SignInButton>
			) : clerk.userId ? (
				<SignOutButton>
					<Button variant="outline">Sign out</Button>
				</SignOutButton>
			) : null}

			{identity ? (
				<section className="grid gap-2">
					<h2 className="text-sm font-medium">Identity Convex sees</h2>
					<pre className="overflow-x-auto rounded-lg border bg-muted p-3 text-xs">
						{JSON.stringify(identity, null, 2)}
					</pre>
				</section>
			) : null}
		</>
	);
}
