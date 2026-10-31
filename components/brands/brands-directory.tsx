'use client';

// Brands, until its own directory arrives (issue 166): signed in, Discover's grid of brands to
// follow; signed out, the ways in.
import { useConvexAuth } from 'convex/react';
import { StoreIcon } from 'lucide-react';
import Link from 'next/link';
import { DiscoverGrid } from '@/components/publishers/discover-grid';
import { Button } from '@/components/ui/button';
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle
} from '@/components/ui/empty';
import { authHref } from '@/lib/auth-links';

export function BrandsDirectory() {
	const { isLoading, isAuthenticated } = useConvexAuth();
	if (isLoading) return null;
	if (isAuthenticated) return <DiscoverGrid />;
	return (
		<Empty className="flex-1">
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<StoreIcon />
				</EmptyMedia>
				<EmptyTitle>Brands on Email Mark</EmptyTitle>
				<EmptyDescription>
					Sign up to follow brands and get their promotions in your inbox.
				</EmptyDescription>
			</EmptyHeader>
			<EmptyContent className="flex-row justify-center">
				<Button nativeButton={false} render={<Link href={authHref('sign-up', '/brands')} />}>
					Sign up
				</Button>
				<Button
					variant="outline"
					nativeButton={false}
					render={<Link href={authHref('sign-in', '/brands')} />}
				>
					Sign in
				</Button>
			</EmptyContent>
		</Empty>
	);
}
