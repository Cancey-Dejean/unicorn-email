import { SignUp } from '@clerk/nextjs';
import type { Metadata } from 'next';
import { PrivacyLink } from '@/components/privacy/privacy-link';

export const metadata: Metadata = { title: 'Sign up · Unicorn Email' };

// Clerk's catch-all route has no static params to validate against, so instant-navigation
// validation can't render it. Navigation here may wait for the server.
export const instant = false;

export default function SignUpPage() {
	// A plain sign-up goes on to the persona choice. One from a Follow button has its own
	// `redirect_url`, which wins, so it returns to that brand.
	return (
		<>
			<SignUp fallbackRedirectUrl="/welcome" />
			<p className="max-w-sm text-center text-xs text-muted-foreground">
				By signing up, you agree that we handle your data as our{' '}
				<PrivacyLink>Privacy Policy</PrivacyLink> says.
			</p>
		</>
	);
}
