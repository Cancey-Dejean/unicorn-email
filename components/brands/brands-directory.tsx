'use client';

// The Brands directory (issue 166), from design 12's pick: a search field, the category chips,
// then every approved brand as a plain row ending in Follow, or Sign up to follow for a
// visitor. Search finds brands by name, description or category, within the chosen category.
// The list arrives server-rendered and stays live.
import { usePreloadedQuery, type Preloaded } from 'convex/react';
import { SearchIcon, SearchXIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FollowDialog, type Confirming } from '@/components/inbox/follow-dialog';
import { PublisherAvatar } from '@/components/inbox/publisher-avatar';
import { Button } from '@/components/ui/button';
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { api } from '@/convex/_generated/api';
import { emailCount } from '@/lib/brands';
import { FollowButton, followParam, SignUpPrompt } from './follow-button';

const all = 'All';

type Listed = ReturnType<typeof usePreloadedQuery<typeof api.brands.list>>['brands'][number];

export function BrandsDirectory({
	preloaded,
	signedIn
}: {
	preloaded: Preloaded<typeof api.brands.list>;
	signedIn: boolean;
}) {
	const { brands, categories } = usePreloadedQuery(preloaded);
	const [query, setQuery] = useState('');
	const [category, setCategory] = useState(all);
	const [confirming, setConfirming] = useState<Confirming | null>(null);
	const [signUpFor, setSignUpFor] = useState<Listed['brand'] | null>(null);
	useFollowOnReturn(brands, signedIn, setConfirming);

	const words = query.trim().toLowerCase();
	const shown = brands.filter(
		({ brand }) =>
			(category === all || brand.category === category) &&
			(words === '' ||
				[brand.name, brand.description, brand.category].some((text) =>
					text.toLowerCase().includes(words)
				))
	);

	return (
		<div className="min-h-0 flex-1 overflow-y-auto">
			<div className="mx-auto max-w-3xl px-4 py-8">
				<h2 className="text-lg font-semibold">Brands on Email Mark</h2>
				<p className="mt-1 text-sm text-muted-foreground">
					Read what they’ve made public, no account needed. Follow to get everything in your inbox.
				</p>
				<div className="relative mt-4">
					<SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
					<Input
						type="search"
						className="ps-8"
						placeholder="Search brands"
						aria-label="Search brands"
						value={query}
						onChange={(event) => setQuery(event.target.value)}
					/>
				</div>
				<ToggleGroup
					variant="outline"
					size="sm"
					spacing={0}
					value={[category]}
					onValueChange={(value) => value[0] && setCategory(value[0])}
					aria-label="Category"
					className="mt-3 flex-wrap"
				>
					{[all, ...categories].map((option) => (
						<ToggleGroupItem key={option} value={option}>
							{option}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
				{/* Announces the count as the search or category changes. */}
				<p className="sr-only" aria-live="polite">
					{shown.length === 1 ? '1 brand' : `${shown.length} brands`}
				</p>

				{shown.length === 0 ? (
					<Empty className="mt-8">
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<SearchXIcon />
							</EmptyMedia>
							<EmptyTitle>
								{query.trim() ? `No brands match “${query.trim()}”` : 'No brands here yet'}
							</EmptyTitle>
							<EmptyDescription>
								Check the spelling, or clear the search and category.
							</EmptyDescription>
						</EmptyHeader>
						<EmptyContent>
							<Button
								variant="outline"
								onClick={() => {
									setQuery('');
									setCategory(all);
								}}
							>
								Show all brands
							</Button>
						</EmptyContent>
					</Empty>
				) : (
					<ul className="mt-4 divide-y">
						{shown.map(({ brand, publicEmails, following }) => (
							<li key={brand._id} className="flex items-center gap-3 py-3">
								<Link
									href={`/brands/${brand.slug}`}
									className="flex min-w-0 flex-1 items-center gap-3 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
								>
									<PublisherAvatar name={brand.name} className="size-10" />
									<span className="min-w-0 flex-1">
										<span className="block truncate font-medium">{brand.name}</span>
										<span className="block truncate text-sm text-muted-foreground">
											{brand.description}
										</span>
										<span className="block text-xs text-muted-foreground">
											{brand.category} · {emailCount(publicEmails)}
										</span>
									</span>
								</Link>
								<FollowButton
									name={brand.name}
									signedIn={signedIn}
									following={following}
									onClick={() =>
										signedIn
											? setConfirming({
													publisher: brand,
													action: following ? 'unfollow' : 'follow'
												})
											: setSignUpFor(brand)
									}
								/>
							</li>
						))}
					</ul>
				)}
			</div>
			<FollowDialog confirming={confirming} source="brands" onClose={() => setConfirming(null)} />
			<SignUpPrompt brand={signUpFor} returnTo="/brands" onClose={() => setSignUpFor(null)} />
		</div>
	);
}

/**
 * Back from Sign up to follow, signed in: asks to confirm following the brand named in the
 * address, then drops it from the address. Following still needs their consent.
 */
function useFollowOnReturn(
	brands: Listed[],
	signedIn: boolean,
	ask: (confirming: Confirming) => void
) {
	const slug = useSearchParams().get(followParam);
	const pathname = usePathname();
	const router = useRouter();
	useEffect(() => {
		if (slug === null || !signedIn) return;
		const listed = brands.find((b) => b.brand.slug === slug);
		if (listed && !listed.following) ask({ publisher: listed.brand, action: 'follow' });
		router.replace(pathname, { scroll: false });
	}, [slug, signedIn, brands, ask, pathname, router]);
}
