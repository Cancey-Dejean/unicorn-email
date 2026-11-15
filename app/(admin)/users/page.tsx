import type { Metadata } from 'next';
import { AdminUsers } from '@/components/admin/admin-users';
import { AuditLog } from '@/components/admin/audit-log';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = { title: 'Users · Unicorn Email' };

export default function UsersPage() {
	return (
		<>
			<SiteHeader title="Users">
				<WhenAuthenticated fallback={null}>
					<AuditLog />
				</WhenAuthenticated>
			</SiteHeader>
			<WhenAuthenticated fallback={null}>
				<AdminUsers />
			</WhenAuthenticated>
		</>
	);
}
