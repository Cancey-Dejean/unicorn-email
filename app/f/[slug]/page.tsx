import { auth } from '@clerk/nextjs/server';
import { fetchQuery, preloadQuery, preloadedQueryResult } from 'convex/nextjs';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { FollowPage } from '@/components/brands/follow-page';
import { api } from '@/convex/_generated/api';

export async function generateMetadata({ params }: PageProps<'/f/[slug]'>): Promise<Metadata> {
	// Convex's client calls `Math.random()` when created, so it has to wait for the request.
	await connection();
	const page = await fetchQuery(api.brands.brand, { slug: (await params).slug });
	if (page === null) return { title: 'Not found · Unicorn Email' };
	return {
		title: `Follow ${page.brand.name} · Unicorn Email`,
		description: page.brand.description
	};
}

// A publisher's follow link (issue 68, design 20 option 2): one page whose only job is
// following. Open to everyone; `brands.brand` is null for a brand a visitor may not see.
export default function FollowLinkPage({ params }: PageProps<'/f/[slug]'>) {
	return (
		<Suspense>
			<Follow params={params} />
		</Suspense>
	);
}

async function Follow({ params }: Pick<PageProps<'/f/[slug]'>, 'params'>) {
	await connection();
	const { slug } = await params;
	const { userId, getToken } = await auth();
	// Signed in, the caller's token lets it say whether they follow the brand.
	const token = userId ? ((await getToken({ template: 'convex' })) ?? undefined) : undefined;
	const preloaded = await preloadQuery(api.brands.brand, { slug }, { token });
	if (preloadedQueryResult(preloaded) === null) notFound();
	return <FollowPage preloaded={preloaded} signedIn={userId !== null} />;
}
