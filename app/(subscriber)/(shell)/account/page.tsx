import type { Metadata } from 'next';
import { AccountPage } from '@/components/account/account-page';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = { title: 'Account · Unicorn Email' };

export default function Account() {
	return (
		<>
			<SiteHeader title="Account" />
			<WhenAuthenticated fallback={null}>
				<AccountPage />
			</WhenAuthenticated>
		</>
	);
}
