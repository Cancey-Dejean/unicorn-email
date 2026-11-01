import { fetchQuery } from 'convex/nextjs';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { api } from '@/convex/_generated/api';

export const metadata: Metadata = { title: 'Brand · Email Mark' };

// A brand's page, signed in or not. Its design arrives with issue 167; for now, the brand and
// links to its public emails. `brands.brand` is null for anything a visitor may not see.
export default function BrandPage({ params }: PageProps<'/brands/[slug]'>) {
	return (
		<Suspense>
			<Brand params={params} />
		</Suspense>
	);
}

async function Brand({ params }: Pick<PageProps<'/brands/[slug]'>, 'params'>) {
	const { slug } = await params;
	const page = await fetchQuery(api.brands.brand, { slug });
	if (page === null) notFound();
	return (
		<>
			<SiteHeader title={page.brand.name} />
			<div className="min-h-0 flex-1 overflow-y-auto p-4 lg:p-6">
				<p className="text-sm text-muted-foreground">{page.brand.description}</p>
				<ul className="mt-4 space-y-2">
					{page.emails.map((email) => (
						<li key={email._id}>
							<Link href={`/brands/${page.brand.slug}/${email._id}`} className="underline">
								{email.title}
							</Link>
						</li>
					))}
				</ul>
			</div>
		</>
	);
}
