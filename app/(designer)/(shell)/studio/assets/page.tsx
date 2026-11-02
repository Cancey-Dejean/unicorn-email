import type { Metadata } from 'next';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SiteHeader } from '@/components/site-header';
import { AssetLibrary } from '@/components/studio/assets/asset-library';
import { StudioNav } from '@/components/studio/lists/studio-nav';

export const metadata: Metadata = { title: 'Assets · Studio · Unicorn Email' };

export default function AssetsPage() {
	return (
		<>
			{/* On phones the studio links say where you are, so the title makes room. */}
			<SiteHeader title="Assets" titleClassName="max-sm:sr-only">
				<StudioNav />
			</SiteHeader>
			<div className="min-h-0 flex-1 overflow-y-auto">
				<WhenAuthenticated fallback={null}>
					<AssetLibrary />
				</WhenAuthenticated>
			</div>
		</>
	);
}
