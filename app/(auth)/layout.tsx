// Sign-in, sign-up and onboarding: a muted page, the name above, one card on the canvas.
// Approved design: auth and onboarding (designs group 10), option 3.
import { Suspense } from 'react';
import { Brand } from '@/components/brand';
import { PrivacyLink } from '@/components/privacy/privacy-link';

export default function AuthLayout({ children }: LayoutProps<'/'>) {
	return (
		<div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-4 py-10">
			<Brand />
			{/* Clerk's catch-all components read the request, so Cache Components needs a boundary. */}
			<Suspense>{children}</Suspense>
			<footer className="text-xs text-muted-foreground">
				<PrivacyLink>Privacy</PrivacyLink>
			</footer>
		</div>
	);
}
