import { LayoutDashboardIcon } from 'lucide-react';
import type { Metadata } from 'next';
import { AreaPlaceholder } from '@/components/area-placeholder';

export const metadata: Metadata = { title: 'Studio · Email Mark' };

export default function StudioPage() {
	return (
		<AreaPlaceholder
			title="Studio"
			icon={<LayoutDashboardIcon />}
			heading="No promotions yet"
			description="Your publisher's promotions and templates will show up here."
		/>
	);
}
