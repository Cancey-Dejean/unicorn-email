import type { Metadata } from 'next';
import { Suspense } from 'react';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SiteHeader } from '@/components/site-header';
import { StudioNav } from '@/components/studio/lists/studio-nav';
import { SeriesPage } from '@/components/studio/series/series-page';

export const metadata: Metadata = { title: 'Series · Studio · Unicorn Email' };

export default function StudioSeriesPage() {
	return (
		<>
			{/* On phones the studio links say where you are, so the title makes room. */}
			<SiteHeader title="Series" titleClassName="max-sm:sr-only">
				<StudioNav />
			</SiteHeader>
			<div className="@container/main min-h-0 flex-1 overflow-y-auto">
				<Suspense fallback={null}>
					<WhenAuthenticated fallback={null}>
						<SeriesPage />
					</WhenAuthenticated>
				</Suspense>
			</div>
		</>
	);
}
