'use client';

import { SignOutButton, useUser } from '@clerk/nextjs';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export function Account() {
	const { isLoaded, isSignedIn, user } = useUser();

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
