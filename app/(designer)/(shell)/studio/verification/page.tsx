import type { Metadata } from 'next';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SiteHeader } from '@/components/site-header';
import { StudioNav } from '@/components/studio/lists/studio-nav';
import { GetVerified } from '@/components/studio/verification/get-verified';

export const metadata: Metadata = { title: 'Get verified · Studio · Unicorn Email' };

export default function VerificationPage() {
	return (
		<>
			{/* On phones the studio links say where you are, so the title makes room. */}
			<SiteHeader title="Get verified" titleClassName="max-sm:sr-only">
				<StudioNav />
			</SiteHeader>
			<div className="min-h-0 flex-1 overflow-y-auto">
				<WhenAuthenticated fallback={null}>
					<GetVerified />
				</WhenAuthenticated>
			</div>
		</>
	);
}
