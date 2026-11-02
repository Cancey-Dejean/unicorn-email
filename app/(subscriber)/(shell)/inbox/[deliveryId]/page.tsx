import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ReadingPane } from '@/components/inbox/reading-pane';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';

export const metadata: Metadata = { title: 'Promotion · Unicorn Email' };

// The pane reads the URL and needs the caller's token, so it renders behind both; until then
// the list underneath is all there is to see.
export default function ReadingPanePage() {
	return (
		<Suspense>
			<WhenAuthenticated fallback={null}>
				<ReadingPane />
			</WhenAuthenticated>
		</Suspense>
	);
}
