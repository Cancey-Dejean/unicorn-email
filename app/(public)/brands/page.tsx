import { auth } from '@clerk/nextjs/server';
import { preloadQuery } from 'convex/nextjs';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { BrandsDirectory } from '@/components/brands/brands-directory';
import { SiteHeader } from '@/components/site-header';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';

export const metadata: Metadata = {
	title: 'Brands · Unicorn Email',
	description: 'Every brand on Unicorn Email, and the emails they’ve made public.'
};

const loading = (
	<div className="mx-auto w-full max-w-3xl space-y-3 px-4 py-8" aria-busy="true">
		<output className="sr-only">Loading brands…</output>
		{[0, 1, 2, 3].map((i) => (
			<Skeleton key={i} className="h-14" />
		))}
	</div>
);

export default function BrandsPage() {
	return (
		<>
			<SiteHeader title="Brands" />
			<Suspense fallback={loading}>
				<Directory />
			</Suspense>
		</>
	);
}

/**
 * Rendered on the server, so the directory can be shared and indexed. Signed in, the caller's
 * token lets `brands.list` say which brands they follow.
 */
async function Directory() {
	// Convex's client calls `Math.random()` when created, so it has to wait for the request.
	await connection();
	const { userId, getToken } = await auth();
	const token = userId ? ((await getToken({ template: 'convex' })) ?? undefined) : undefined;
	const preloaded = await preloadQuery(api.brands.list, {}, { token });
	return <BrandsDirectory preloaded={preloaded} signedIn={userId !== null} />;
}
