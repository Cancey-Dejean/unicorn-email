import { StoreIcon } from 'lucide-react';
import type { Metadata } from 'next';
import { AreaPlaceholder } from '@/components/area-placeholder';

export const metadata: Metadata = { title: 'Admin · Email Mark' };

export default function AdminPage() {
	return (
		<AreaPlaceholder
			title="Publishers"
			icon={<StoreIcon />}
			heading="No publishers waiting"
			description="Publisher applications to approve or suspend will show up here."
		/>
	);
}
