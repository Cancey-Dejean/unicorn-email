import type { Metadata } from 'next';
import { Suspense } from 'react';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { NewPromotionPage } from '@/components/studio/new-promotion-page';

export const metadata: Metadata = { title: 'New promotion · Studio · Unicorn Email' };

// New promotion (issue 70): a full page, outside the sidebar shell, like the editor it opens.
export default function NewPromotionRoute() {
	return (
		<Suspense>
			<WhenAuthenticated fallback={null}>
				<NewPromotionPage />
			</WhenAuthenticated>
		</Suspense>
	);
}
