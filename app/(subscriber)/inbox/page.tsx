import { InboxIcon } from 'lucide-react';
import type { Metadata } from 'next';
import { AreaPlaceholder } from '@/components/area-placeholder';

export const metadata: Metadata = { title: 'Inbox · Email Mark' };

export default function InboxPage() {
	return (
		<AreaPlaceholder
			title="Inbox"
			icon={<InboxIcon />}
			heading="Nothing here yet"
			description="Promotions from publishers you follow will show up here."
		/>
	);
}
