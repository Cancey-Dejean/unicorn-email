import type { Metadata } from 'next';
import { ActivityPage } from '@/components/activity/activity-page';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = { title: 'Activity · Unicorn Email' };

export default function Page() {
	return (
		<>
			<SiteHeader title="Activity" />
			<div className="min-h-0 flex-1 overflow-y-auto">
				<WhenAuthenticated fallback={null}>
					<ActivityPage />
				</WhenAuthenticated>
			</div>
		</>
	);
}
