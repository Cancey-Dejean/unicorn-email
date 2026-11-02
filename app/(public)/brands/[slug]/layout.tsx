import { auth } from '@clerk/nextjs/server';
import { fetchQuery, preloadQuery, preloadedQueryResult } from 'convex/nextjs';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { BrandPane } from '@/components/brands/brand-pane';
import { SiteHeader } from '@/components/site-header';
import { api } from '@/convex/_generated/api';

export async function generateMetadata({
	params
}: LayoutProps<'/brands/[slug]'>): Promise<Metadata> {
	// Convex's client calls `Math.random()` when created, so it has to wait for the request.
	await connection();
	const page = await fetchQuery(api.brands.brand, { slug: (await params).slug });
	if (page === null) return { title: 'Not found · Unicorn Email' };
	return {
		title: `${page.brand.name} · Brands · Unicorn Email`,
		description: page.brand.description
	};
}

// A brand's page and its emails' own addresses share this: the brand down the left, the chosen
// email beside it. Server-rendered, so it can be shared and indexed. `brands.brand` is null for
// a brand a visitor may not see, which is not found.
export default function BrandLayout({ params, children }: LayoutProps<'/brands/[slug]'>) {
	return (
		<Suspense fallback={<SiteHeader title="Brands" />}>
			<Brand params={params}>{children}</Brand>
		</Suspense>
	);
}

async function Brand({
	params,
	children
}: Pick<LayoutProps<'/brands/[slug]'>, 'params' | 'children'>) {
	await connection();
	const { slug } = await params;
	const { userId, getToken } = await auth();
	// Signed in, the caller's token lets it say whether they follow the brand.
	const token = userId ? ((await getToken({ template: 'convex' })) ?? undefined) : undefined;
	const preloaded = await preloadQuery(api.brands.brand, { slug }, { token });
	const page = preloadedQueryResult(preloaded);
	if (page === null) notFound();
	return (
		<>
			<SiteHeader title={page.brand.name} />
			<BrandPane preloaded={preloaded} signedIn={userId !== null}>
				{children}
			</BrandPane>
		</>
	);
}
