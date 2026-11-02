import type { Metadata } from 'next';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SiteHeader } from '@/components/site-header';
import { PromotionsList } from '@/components/studio/lists/promotions-table';
import { StudioNav } from '@/components/studio/lists/studio-nav';

export const metadata: Metadata = { title: 'Promotions · Studio · Unicorn Email' };

export default function PromotionsPage() {
	return (
		<>
			{/* On phones the studio links say where you are, so the title makes room. */}
			<SiteHeader title="Promotions" titleClassName="max-sm:sr-only">
				<StudioNav />
			</SiteHeader>
			<div className="min-h-0 flex-1 overflow-y-auto">
				<WhenAuthenticated fallback={null}>
					<PromotionsList />
				</WhenAuthenticated>
			</div>
		</>
	);
}
