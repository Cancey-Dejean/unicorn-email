import type { Metadata } from 'next';
import { AdminPublishers } from '@/components/admin/admin-publishers';
import { AdminReports } from '@/components/admin/admin-reports';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = { title: 'Admin · Email Mark' };

export default function AdminPage() {
	return (
		<>
			<SiteHeader title="Publishers">
				<WhenAuthenticated fallback={null}>
					<AdminReports />
				</WhenAuthenticated>
			</SiteHeader>
			<WhenAuthenticated fallback={null}>
				<AdminPublishers />
			</WhenAuthenticated>
		</>
	);
}
