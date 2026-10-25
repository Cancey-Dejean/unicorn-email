import type { Metadata } from 'next';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { DiscoverGrid } from '@/components/publishers/discover-grid';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = { title: 'Discover · Email Mark' };

export default function DiscoverPage() {
	return (
		<>
			<SiteHeader title="Discover" />
			<WhenAuthenticated fallback={null}>
				<DiscoverGrid />
			</WhenAuthenticated>
		</>
	);
}
