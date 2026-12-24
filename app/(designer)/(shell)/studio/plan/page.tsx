import type { Metadata } from 'next';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SiteHeader } from '@/components/site-header';
import { StudioNav } from '@/components/studio/lists/studio-nav';
import { PlanPage } from '@/components/studio/plan/plan-page';

export const metadata: Metadata = { title: 'Plan · Studio · Unicorn Email' };

export default function StudioPlanPage() {
	return (
		<>
			{/* On phones the studio links say where you are, so the title makes room. */}
			<SiteHeader title="Plan" titleClassName="max-sm:sr-only">
				<StudioNav />
			</SiteHeader>
			<div className="min-h-0 flex-1 overflow-y-auto">
				<WhenAuthenticated fallback={null}>
					<PlanPage />
				</WhenAuthenticated>
			</div>
		</>
	);
}
