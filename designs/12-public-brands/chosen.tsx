'use client';

// 12 Public brands · Chosen: Option 1 with search
//
// The owner's pick: option 1 as built, with a search field above the categories on Brands. It
// finds brands by name, description or category, together with the chosen category.
//
// Mobbin references: as option 1 (Record Club, WhatsApp, Matter, Basecamp). The search field is
// the owner's addition, in the style of Discover's search (04).
import { BadgeCheckIcon, SearchIcon, SearchXIcon } from 'lucide-react';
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
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { BrandPage } from './option-1';
import { CategoryChips } from './parts/brand-bits';
import { emailCount } from './parts/brands-data';
import { useBrands, type BrandsState } from './parts/brands-state';
import { FollowButton, SignUpPrompt } from './parts/follow-button';
import { PublicShell } from './parts/public-shell';
import { ScreenPicker } from './parts/screen-picker';
import { StudioVisibility } from './parts/studio-visibility';

export default function ChosenPublicBrands() {
	const state = useBrands();
	return (
		<>
			{state.screen === 'studio' ? (
				<StudioVisibility state={state} kind="radio" />
			) : state.screen === 'directory' ? (
				<PublicShell state={state} title="Brands">
					<Directory state={state} />
				</PublicShell>
			) : (
				<PublicShell state={state} title={state.brand.name}>
					<BrandPage key={state.screen} state={state} linked={state.screen === 'email'} />
				</PublicShell>
			)}
			<SignUpPrompt state={state} />
			<ScreenPicker state={state} />
		</>
	);
}

function Directory({ state }: { state: BrandsState }) {
	const brands = state.visibleBrands;
	return (
		<div className="mx-auto max-w-3xl px-4 py-8">
			<h2 className="text-lg font-semibold">Brands on Unicorn Email</h2>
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
					value={state.query}
					onChange={(event) => state.setQuery(event.target.value)}
				/>
			</div>
			<CategoryChips state={state} className="mt-3" />
			{/* Announces the count as the search or category changes. */}
			<p className="sr-only" aria-live="polite">
				{brands.length === 1 ? '1 brand' : `${brands.length} brands`}
			</p>

			{brands.length === 0 ? (
				<Empty className="mt-8">
					<EmptyHeader>
						<EmptyMedia variant="icon">
							<SearchXIcon />
						</EmptyMedia>
						<EmptyTitle>
							{state.query.trim()
								? `No brands match “${state.query.trim()}”`
								: 'No brands here yet'}
						</EmptyTitle>
						<EmptyDescription>
							Check the spelling, or clear the search and category.
						</EmptyDescription>
					</EmptyHeader>
					<EmptyContent>
						<Button
							variant="outline"
							onClick={() => {
								state.setQuery('');
								state.setCategory(null);
							}}
						>
							Show all brands
						</Button>
					</EmptyContent>
				</Empty>
			) : (
				<ul className="mt-4 divide-y">
					{brands.map((brand) => (
						<li key={brand.slug} className="flex items-center gap-3 py-3">
							<button
								type="button"
								className="flex min-w-0 flex-1 items-center gap-3 rounded-md text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
								onClick={() => state.openBrand(brand)}
							>
								<PublisherAvatar publisher={brand} className="size-10" />
								<span className="min-w-0 flex-1">
									<span className="flex items-center gap-1 font-medium">
										<span className="truncate">{brand.name}</span>
										{brand.verified ? (
											<BadgeCheckIcon
												className="size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
												aria-label="Verified"
											/>
										) : null}
									</span>
									<span className="block truncate text-sm text-muted-foreground">
										{brand.description}
									</span>
									<span className="block text-xs text-muted-foreground">
										{brand.category} · {emailCount(brand.emails.length)}
									</span>
								</span>
							</button>
							<FollowButton state={state} brand={brand} />
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
