import type { Metadata } from 'next';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SiteHeader } from '@/components/site-header';
import { StudioDashboard } from '@/components/studio/lists/dashboard';
import { StudioNav } from '@/components/studio/lists/studio-nav';

export const metadata: Metadata = { title: 'Studio · Unicorn Email' };

export default function StudioPage() {
	return (
		<>
			{/* On phones the studio links say where you are, so the title makes room. */}
			<SiteHeader title="Dashboard" titleClassName="max-sm:sr-only">
				<StudioNav />
			</SiteHeader>
			<div className="min-h-0 flex-1 overflow-y-auto">
				<WhenAuthenticated fallback={null}>
					<StudioDashboard />
				</WhenAuthenticated>
			</div>
		</>
	);
}
