import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ReadingPane } from '@/components/inbox/reading-pane';
import { WhenOnline } from '@/components/inbox/offline/inbox-gate';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';

export const metadata: Metadata = { title: 'Promotion · Unicorn Email' };

// The pane reads the URL and needs the caller's token, so it renders behind both; until then
// the list underneath is all there is to see. Offline, the offline inbox opens it instead.
export default function ReadingPanePage() {
	return (
		<Suspense>
			<WhenOnline>
				<WhenAuthenticated fallback={null}>
					<ReadingPane />
				</WhenAuthenticated>
			</WhenOnline>
		</Suspense>
	);
}
