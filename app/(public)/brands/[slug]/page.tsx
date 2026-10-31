import { fetchQuery } from 'convex/nextjs';
import { Suspense } from 'react';
import { PublicEmail } from '@/components/brands/public-email';
import { api } from '@/convex/_generated/api';

// The brand's own address: its newest public email in the reading pane, as in design 12. On
// phones the pane is hidden and the list shows; opening an email goes to its own address.
export default function BrandPage({ params }: PageProps<'/brands/[slug]'>) {
	return (
		<Suspense>
			<Newest params={params} />
		</Suspense>
	);
}

async function Newest({ params }: Pick<PageProps<'/brands/[slug]'>, 'params'>) {
	const { slug } = await params;
	const page = await fetchQuery(api.brands.brand, { slug });
	const newest = page?.emails[0];
	if (!newest) return null;
	const found = await fetchQuery(api.brands.promotion, { slug, promotionId: newest._id });
	return found && <PublicEmail {...found} />;
}
