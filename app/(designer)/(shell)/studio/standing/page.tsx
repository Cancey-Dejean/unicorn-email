import type { Metadata } from 'next';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SiteHeader } from '@/components/site-header';
import { StudioNav } from '@/components/studio/lists/studio-nav';
import { Standing } from '@/components/studio/standing/standing';

export const metadata: Metadata = { title: 'Standing · Studio · Unicorn Email' };

export default function StandingPage() {
	return (
		<>
			{/* On phones the studio links say where you are, so the title makes room. */}
			<SiteHeader title="Standing" titleClassName="max-sm:sr-only">
				<StudioNav />
			</SiteHeader>
			<div className="min-h-0 flex-1 overflow-y-auto">
				<WhenAuthenticated fallback={null}>
					<Standing />
				</WhenAuthenticated>
			</div>
		</>
	);
}
