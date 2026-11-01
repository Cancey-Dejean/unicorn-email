import type { Metadata } from 'next';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { Onboarding } from '@/components/onboarding/onboarding';

export const metadata: Metadata = { title: 'Welcome · Email Mark' };

export default function WelcomePage() {
	return (
		<WhenAuthenticated fallback={null}>
			<Onboarding start="persona" />
		</WhenAuthenticated>
	);
}
