import type { Metadata } from 'next';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { Onboarding } from '@/components/onboarding/onboarding';

export const metadata: Metadata = { title: 'Welcome · Unicorn Email' };

export default function WelcomePage() {
	return (
		<WhenAuthenticated fallback={null}>
			<Onboarding start="persona" />
		</WhenAuthenticated>
	);
}
