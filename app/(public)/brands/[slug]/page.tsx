import { fetchQuery } from 'convex/nextjs';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { PublicEmail } from '@/components/brands/public-email';
import { api } from '@/convex/_generated/api';
import { linkWindowNow } from '@/convex/lib/contentLinkWindow';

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
	// Convex's client calls `Math.random()` when created, so it has to wait for the request.
	await connection();
	const { slug } = await params;
	const page = await fetchQuery(api.brands.brand, { slug });
	const newest = page?.emails[0];
	if (!newest) return null;
	const args = { slug, promotionId: newest._id };
	const linkWindow = linkWindowNow();
	const [found, link, interactive] = await Promise.all([
		fetchQuery(api.brands.promotion, args),
		fetchQuery(api.brands.contentLink, { ...args, window: linkWindow }),
		fetchQuery(api.brands.interactiveLink, { ...args, window: linkWindow })
	]);
	return found && <PublicEmail {...found} src={link?.url ?? null} interactive={interactive} />;
}
