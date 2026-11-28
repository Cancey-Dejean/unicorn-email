'use client';

import { useClerk, useUser } from '@clerk/nextjs';
import { NavUser } from '@/components/nav-user';
import { forgetThisDevice } from '@/lib/offline/store';

/** The sidebar's user menu for the signed-in Clerk user, with a working "Log out". */
export function AppUser() {
	const { user } = useUser();
	const { signOut } = useClerk();
	const email = user?.primaryEmailAddress?.emailAddress ?? '';
	return (
		<NavUser
			user={{ name: user?.fullName || email, email, avatar: user?.imageUrl ?? '' }}
			accountHref="/account"
			// This device's offline copy of the inbox (issue 73) goes first.
			onLogOut={() => void forgetThisDevice().then(() => signOut({ redirectUrl: '/' }))}
		/>
	);
}
