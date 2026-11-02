import { SignIn } from '@clerk/nextjs';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Sign in · Unicorn Email' };

// Clerk's catch-all route has no static params to validate against, so instant-navigation
// validation can't render it. Navigation here may wait for the server.
export const instant = false;

export default function SignInPage() {
	return <SignIn />;
}
