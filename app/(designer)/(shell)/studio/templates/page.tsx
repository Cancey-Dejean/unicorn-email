import type { Metadata } from 'next';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SiteHeader } from '@/components/site-header';
import { StudioNav } from '@/components/studio/lists/studio-nav';
import { TemplateGallery } from '@/components/studio/lists/template-gallery';

export const metadata: Metadata = { title: 'Templates · Studio · Unicorn Email' };

export default function TemplatesPage() {
	return (
		<>
			{/* On phones the studio links say where you are, so the title makes room. */}
			<SiteHeader title="Templates" titleClassName="max-sm:sr-only">
				<StudioNav />
			</SiteHeader>
			<div className="min-h-0 flex-1 overflow-y-auto">
				<WhenAuthenticated fallback={null}>
					<TemplateGallery />
				</WhenAuthenticated>
			</div>
		</>
	);
}
