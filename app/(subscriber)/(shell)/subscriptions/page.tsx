import type { Metadata } from 'next';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SubscriptionsList } from '@/components/publishers/subscriptions-list';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = { title: 'Subscriptions · Unicorn Email' };

export default function SubscriptionsPage() {
	return (
		<>
			<SiteHeader title="Subscriptions" />
			<WhenAuthenticated fallback={null}>
				<SubscriptionsList />
			</WhenAuthenticated>
		</>
	);
}
