import { SignIn } from '@clerk/nextjs';
import type { Metadata } from 'next';
import { authConfigured } from '@/lib/config';
import { NotConfigured } from '../../not-configured';

export const metadata: Metadata = { title: 'Sign in · Email Mark' };

// Clerk's catch-all route has no static params to validate against, so instant-navigation
// validation can't render it. Navigation here may wait for the server.
export const instant = false;

export default function SignInPage() {
	return authConfigured ? <SignIn /> : <NotConfigured />;
}
