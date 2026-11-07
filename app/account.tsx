'use client';

import { SignOutButton, useUser } from '@clerk/nextjs';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

export function Account() {
	const { isLoaded, isSignedIn, user } = useUser();
	const router = useRouter();

	// Right after signing in, Clerk moves to `/` before the server sees the new session, so
	// `proxy.ts` takes the request as signed out and this page shows. Once the browser knows the
	// person is signed in, asking the server again lets the proxy send them to their area.
	// `landingPath` never returns `/`, so this can't loop.
	useEffect(() => {
		if (isSignedIn) router.refresh();
	}, [isSignedIn, router]);

	if (!isLoaded) {
		return <output className="text-sm text-muted-foreground">Loading…</output>;
	}

	if (isSignedIn) {
		const email = user.primaryEmailAddress?.emailAddress;
		return (
			<>
				<p className="text-sm">Signed in{email ? ` as ${email}` : ''}</p>
				<SignOutButton>
					<Button variant="outline">Sign out</Button>
				</SignOutButton>
			</>
		);
	}

	return (
		<div className="flex gap-2">
			<Button nativeButton={false} render={<Link href="/sign-in" />}>
				Sign in
			</Button>
			<Button variant="outline" nativeButton={false} render={<Link href="/sign-up" />}>
				Sign up
			</Button>
		</div>
	);
}
