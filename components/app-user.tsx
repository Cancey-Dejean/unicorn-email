'use client';

import { useClerk, useUser } from '@clerk/nextjs';
import { NavUser } from '@/components/nav-user';

/** The sidebar's user menu for the signed-in Clerk user, with a working "Log out". */
export function AppUser() {
	const { user } = useUser();
	const { signOut } = useClerk();
	const email = user?.primaryEmailAddress?.emailAddress ?? '';
	return (
		<NavUser
			user={{ name: user?.fullName || email, email, avatar: user?.imageUrl ?? '' }}
			accountHref="/account"
			onLogOut={() => void signOut({ redirectUrl: '/' })}
		/>
	);
}
