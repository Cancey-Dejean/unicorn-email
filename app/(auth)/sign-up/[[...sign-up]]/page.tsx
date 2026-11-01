import { SignUp } from '@clerk/nextjs';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Sign up · Email Mark' };

// Clerk's catch-all route has no static params to validate against, so instant-navigation
// validation can't render it. Navigation here may wait for the server.
export const instant = false;

export default function SignUpPage() {
	// A plain sign-up goes on to the persona choice. One from a Follow button has its own
	// `redirect_url`, which wins, so it returns to that brand.
	return <SignUp fallbackRedirectUrl="/welcome" />;
}
