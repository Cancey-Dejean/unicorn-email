import { fetchQuery } from 'convex/nextjs';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { SiteHeader } from '@/components/site-header';
import { api } from '@/convex/_generated/api';

export const metadata: Metadata = { title: 'Email · Email Mark' };

// One public email by its own link, signed in or not. Its design arrives with issue 167.
// `brands.promotion` resolves the content from the promotion, and is null unless it is public.
export default function BrandEmailPage({ params }: PageProps<'/brands/[slug]/[promotionId]'>) {
	return (
		<Suspense>
			<BrandEmail params={params} />
		</Suspense>
	);
}

async function BrandEmail({ params }: Pick<PageProps<'/brands/[slug]/[promotionId]'>, 'params'>) {
	const { slug, promotionId } = await params;
	const found = await fetchQuery(api.brands.promotion, { slug, promotionId });
	if (found === null) notFound();
	return (
		<>
			<SiteHeader title={found.email.title} />
			<div className="min-h-0 flex-1 bg-muted p-4">
				<div className="h-full overflow-hidden rounded-lg border">
					<PromotionFrame
						promotion={{ html: found.html, css: found.css }}
						title={`${found.email.title} from ${found.brand.name}`}
					/>
				</div>
			</div>
		</>
	);
}
