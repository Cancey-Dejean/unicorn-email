import type { Metadata } from 'next';
import { Suspense } from 'react';
import { GuidesPage } from '@/components/guides/guides-page';
import { SiteHeader } from '@/components/site-header';
import { getAccess } from '@/lib/access';

export const metadata: Metadata = { title: 'Guides · Unicorn Email' };

async function Guides() {
	const { publisherMember } = await getAccess();
	return <GuidesPage canOpen={publisherMember} />;
}

// Open to everyone signed in, so a guide's link can be shared with someone about to join a brand.
export default function Page() {
	return (
		<>
			<SiteHeader title="Guides" />
			<div className="min-h-0 flex-1 overflow-y-auto">
				<Suspense>
					<Guides />
				</Suspense>
			</div>
		</>
	);
}
