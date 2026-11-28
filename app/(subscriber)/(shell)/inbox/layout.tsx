import { Suspense } from 'react';
import { SkeletonTable } from '@/components/inbox/states';
import { InboxGate } from '@/components/inbox/offline/inbox-gate';
import { SiteHeader } from '@/components/site-header';

const loading = (
	<>
		<SiteHeader title="Inbox" />
		<SkeletonTable />
	</>
);

// The list lives in the layout, so `/inbox` and the reading pane over it
// (`/inbox/[deliveryId]`) share one mounted list: opening and closing a promotion keeps its
// scroll position, selection and focus. The list reads the URL, so it renders behind a boundary.
// Offline, the gate shows this device's copy instead (issue 73).
export default function InboxLayout({ children }: LayoutProps<'/inbox'>) {
	return (
		<>
			<Suspense fallback={loading}>
				<InboxGate loading={loading} />
			</Suspense>
			{children}
		</>
	);
}
