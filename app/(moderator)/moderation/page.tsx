import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ModeratorInbox } from '@/components/moderation/moderator-inbox';
import { getAccess } from '@/lib/access';

export const metadata: Metadata = { title: 'Moderator · Unicorn Email' };

async function Moderator() {
	const { brandModerator, siteModerator, superAdmin } = await getAccess();
	return (
		<ModeratorInbox
			brand={brandModerator}
			site={siteModerator || superAdmin}
			superAdmin={superAdmin}
		/>
	);
}

// The Moderator inbox (design 38): a brand's reports, and what Unicorn Email decides for all brands.
export default function ModeratorPage() {
	return (
		<Suspense>
			<Moderator />
		</Suspense>
	);
}
