import type { Metadata } from 'next';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SiteHeader } from '@/components/site-header';
import { StudioNav } from '@/components/studio/lists/studio-nav';
import { PromotionReport } from '@/components/studio/report/promotion-report';

export const metadata: Metadata = { title: 'Report · Studio · Unicorn Email' };

// A sent promotion's report (issue 67). The promotion comes from the URL; `analytics.report`
// refuses one the caller's publisher doesn't own.
export default function ReportPage() {
	return (
		<>
			{/* On phones the studio links say where you are, so the title makes room. */}
			<SiteHeader title="Report" titleClassName="max-sm:sr-only">
				<StudioNav />
			</SiteHeader>
			<div className="min-h-0 flex-1 overflow-y-auto">
				<WhenAuthenticated fallback={null}>
					<PromotionReport />
				</WhenAuthenticated>
			</div>
		</>
	);
}
