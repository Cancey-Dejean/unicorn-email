import { fetchQuery } from 'convex/nextjs';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { PublicEmail } from '@/components/brands/public-email';
import { api } from '@/convex/_generated/api';
import { linkWindowNow } from '@/convex/lib/contentLinkWindow';

export async function generateMetadata({
	params
}: PageProps<'/brands/[slug]/[promotionId]'>): Promise<Metadata> {
	// Convex's client calls `Math.random()` when created, so it has to wait for the request.
	await connection();
	const found = await fetchQuery(api.brands.promotion, await params);
	if (found === null) return { title: 'Not found · Unicorn Email' };
	return {
		title: `${found.email.title} · ${found.brand.name} · Unicorn Email`,
		description: found.email.preheader || found.brand.description
	};
}

// One public email by its own address, signed in or not. `brands.promotion` resolves the
// content from the promotion, never from a revision or artifact in the address, and is null
// unless the email is this brand's, public, active and sent: not found.
export default function BrandEmailPage({ params }: PageProps<'/brands/[slug]/[promotionId]'>) {
	return (
		<Suspense>
			<BrandEmail params={params} />
		</Suspense>
	);
}

async function BrandEmail({ params }: Pick<PageProps<'/brands/[slug]/[promotionId]'>, 'params'>) {
	await connection();
	const args = await params;
	const linkWindow = linkWindowNow();
	const [found, link, interactive] = await Promise.all([
		fetchQuery(api.brands.promotion, args),
		fetchQuery(api.brands.contentLink, { ...args, window: linkWindow }),
		fetchQuery(api.brands.interactiveLink, { ...args, window: linkWindow })
	]);
	if (found === null) notFound();
	return <PublicEmail {...found} src={link?.url ?? null} interactive={interactive} />;
}
