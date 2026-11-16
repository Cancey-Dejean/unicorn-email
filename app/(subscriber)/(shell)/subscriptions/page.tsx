import type { Metadata } from 'next';
import { Suspense } from 'react';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { NotificationSettingsButton } from '@/components/notifications/notification-settings';
import { SubscriptionsList } from '@/components/publishers/subscriptions-list';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = { title: 'Subscriptions · Unicorn Email' };

export default function SubscriptionsPage() {
	return (
		<>
			<SiteHeader title="Subscriptions">
				<WhenAuthenticated fallback={null}>
					<Suspense fallback={null}>
						<NotificationSettingsButton />
					</Suspense>
				</WhenAuthenticated>
			</SiteHeader>
			<WhenAuthenticated fallback={null}>
				<SubscriptionsList />
			</WhenAuthenticated>
		</>
	);
}
