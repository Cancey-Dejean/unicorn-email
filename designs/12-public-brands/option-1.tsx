'use client';

// 12 Public brands · Option 1: A list, then the brand like an inbox
//
// Brands is a plain list of rows, each ending in its Follow button. A brand opens like the
// inbox: its details and public emails down the left, the chosen email in the reading pane
// beside it. A shared link opens the same page with that email chosen; on phones the email
// comes first, with the way back to the brand above it.
//
// Mobbin references (researched through the Mobbin MCP):
// - Record Club — https://mobbin.com/screens/b1f25329-c946-472e-97c9-7821665104c0
//   Taken: a centred list of avatar-and-name rows with a short line under each and Follow at the end.
// - WhatsApp — https://mobbin.com/screens/ee96648f-f0c6-4623-8049-64c699b5e547
//   Taken: the list of channels on the left and what you picked filling the right.
// - Matter — https://mobbin.com/screens/026a6d38-6e0a-47d0-bb40-e174715d67bb
//   Taken: the profile as a large avatar, the name and Follow above that source's list of posts.
// - Basecamp — https://mobbin.com/screens/47bc6978-7b08-4431-b3b7-521fc26d9438
//   Taken: "Who can see this?" as two plain choices, each saying who it reaches.
import { ArrowLeftIcon, BadgeCheckIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { CategoryChips, NoPublicEmails } from './parts/brand-bits';
import { emailCount, followersNote } from './parts/brands-data';
import { useBrands, type BrandsState } from './parts/brands-state';
import { EmailView } from './parts/email-view';
import { FollowButton, SignUpPrompt } from './parts/follow-button';
import { PublicShell } from './parts/public-shell';
import { ScreenPicker } from './parts/screen-picker';
import { StudioVisibility } from './parts/studio-visibility';

export default function ListThenInbox() {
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
	return (
		<div className="mx-auto max-w-3xl px-4 py-8">
			<h2 className="text-lg font-semibold">Brands on Unicorn Email</h2>
			<p className="mt-1 text-sm text-muted-foreground">
				Read what they’ve made public, no account needed. Follow to get everything in your inbox.
			</p>
			<CategoryChips state={state} className="mt-4" />
			<ul className="mt-4 divide-y">
				{state.visibleBrands.map((brand) => (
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
		</div>
	);
}

export function BrandPage({ state, linked }: { state: BrandsState; linked: boolean }) {
	const brand = state.brand;
	// Phones show one side at a time: a shared link starts on the email, a brand on its list.
	const [reading, setReading] = useState(linked);

	return (
		<div className="flex h-full min-h-0">
			<div
				className={cn(
					'flex w-full shrink-0 flex-col overflow-y-auto md:w-80 md:border-e',
					reading && 'max-md:hidden'
				)}
			>
				<header className="grid gap-3 border-b p-4">
					<Button
						variant="ghost"
						size="sm"
						className="-ms-2 justify-self-start"
						onClick={() => state.setScreen('directory')}
					>
						<ArrowLeftIcon className="rtl:rotate-180" />
						Brands
					</Button>
					<div className="flex items-center gap-3">
						<PublisherAvatar publisher={brand} className="size-14" />
						<div className="min-w-0">
							<h2 className="truncate text-lg font-semibold">{brand.name}</h2>
							<p className="text-sm text-muted-foreground">
								{brand.category} · {brand.cadence}
							</p>
						</div>
					</div>
					<p className="text-sm">{brand.description}</p>
					<FollowButton state={state} brand={brand} className="justify-self-start" />
					<p className="text-xs text-muted-foreground">{followersNote}</p>
				</header>
				{brand.emails.length === 0 ? (
					<NoPublicEmails brand={brand} />
				) : (
					<ul aria-label={`Public emails from ${brand.name}`} className="p-2">
						{brand.emails.map((email) => (
							<li key={email.id}>
								<button
									type="button"
									className="w-full rounded-md p-3 text-start text-sm outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=true]:bg-accent"
									aria-current={state.email?.id === email.id}
									onClick={() => {
										state.openEmail(email);
										setReading(true);
									}}
								>
									<span className="flex items-baseline gap-2">
										<span className="min-w-0 flex-1 truncate font-medium">{email.title}</span>
										<span className="shrink-0 text-xs text-muted-foreground">{email.date}</span>
									</span>
									<span className="mt-0.5 line-clamp-2 block text-muted-foreground">
										{email.preheader}
									</span>
								</button>
							</li>
						))}
					</ul>
				)}
			</div>

			<div className={cn('min-w-0 flex-1', !reading && 'max-md:hidden')}>
				{state.email && state.email.brand.slug === brand.slug ? (
					<div className="flex h-full flex-col">
						<Button
							variant="ghost"
							size="sm"
							className="m-2 self-start md:hidden"
							onClick={() => setReading(false)}
						>
							<ArrowLeftIcon className="rtl:rotate-180" />
							{brand.name}
						</Button>
						<EmailView
							state={state}
							email={state.email}
							showBrand={false}
							className="min-h-0 flex-1"
						/>
					</div>
				) : (
					<div className="grid h-full place-items-center p-8 text-center text-sm text-muted-foreground max-md:hidden">
						{brand.emails.length === 0 ? '' : 'Choose an email to read it here.'}
					</div>
				)}
			</div>
		</div>
	);
}
