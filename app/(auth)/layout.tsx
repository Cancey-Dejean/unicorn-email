// Sign-in and sign-up: a muted page, the name above, Clerk's own card straight on the canvas.
// Approved design: auth and onboarding (designs group 10), option 3.
import { Suspense } from 'react';
import { Brand } from '@/components/brand';

export default function AuthLayout({ children }: LayoutProps<'/'>) {
	return (
		<div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-4 py-10">
			<Brand />
			{/* Clerk's catch-all components read the request, so Cache Components needs a boundary. */}
			<Suspense>{children}</Suspense>
		</div>
	);
}
