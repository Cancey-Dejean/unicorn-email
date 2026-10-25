import { Suspense } from 'react';
import { InboxList } from '@/components/inbox/inbox-list';
import { SkeletonTable } from '@/components/inbox/states';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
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
export default function InboxLayout({ children }: LayoutProps<'/inbox'>) {
	return (
		<>
			<Suspense fallback={loading}>
				<WhenAuthenticated fallback={loading}>
					<InboxList />
				</WhenAuthenticated>
			</Suspense>
			{children}
		</>
	);
}
