import type { Metadata } from 'next';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { Onboarding } from '@/components/onboarding/onboarding';

export const metadata: Metadata = { title: 'Apply to publish · Email Mark' };

export default function ApplyPage() {
	return (
		<WhenAuthenticated fallback={null}>
			<Onboarding start="apply" />
		</WhenAuthenticated>
	);
}
