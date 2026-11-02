'use client';

// 12 Public brands · Option 2: A storefront of their emails
//
// Brands is a grid of cards, each led by a miniature of the brand's latest public email. A brand
// opens as a profile with its emails as a gallery of miniatures; one opens large in a dialog,
// with the next and previous beside it. A shared link opens the email on a page of its own,
// with the brand above it and more of its emails below.
//
// Mobbin references (researched through the Mobbin MCP):
// - Canva — https://mobbin.com/screens/ca0799af-5e59-482b-83f4-642271f58a63
//   Taken: creator cards led by a picture of their work, the avatar overlapping it, Follow under.
// - Kit — https://mobbin.com/screens/bc0367fa-f5ec-47af-8f19-172a4ab4bfe6
//   Taken: a directory of creators as a card grid with filters above it.
// - Dribbble — https://mobbin.com/screens/7395c153-1745-4a68-9a8c-2ea2b38e15a4
//   Taken: a profile header with the name, a line about them and Follow, their work as a grid below.
// - Squarespace — https://mobbin.com/screens/4b685ff1-ec9c-47fb-8479-8cd1a212b279
//   Taken: emails shown as tall miniatures in a grid, the name under each.
// - beehiiv — https://mobbin.com/screens/a1ef764f-2406-4a18-870f-5a0b7d7a0e2b
//   Taken: one email read large in a dialog over the page.
// - Replit — https://mobbin.com/screens/876efe26-6482-4e4e-af8c-61cac871a8b9
//   Taken: "Who can access" as one select that names the audience and says what it means.
import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon, ExternalLinkIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { CategoryChips, NoPublicEmails } from './parts/brand-bits';
import { emailCount, followersNote, type Brand, type PublicEmail } from './parts/brands-data';
import { useBrands, type BrandsState } from './parts/brands-state';
import { CopyLinkButton, EmailThumb, EmailView } from './parts/email-view';
import { FollowButton, SignUpPrompt } from './parts/follow-button';
import { PublicShell } from './parts/public-shell';
import { ScreenPicker } from './parts/screen-picker';
import { StudioVisibility } from './parts/studio-visibility';

export default function StorefrontOfEmails() {
	const state = useBrands();
	return (
		<>
			{state.screen === 'studio' ? (
				<StudioVisibility state={state} kind="select" />
			) : state.screen === 'directory' ? (
				<PublicShell state={state} title="Brands">
					<Directory state={state} />
				</PublicShell>
			) : state.screen === 'brand' ? (
				<PublicShell state={state} title={state.brand.name}>
					<BrandPage state={state} />
				</PublicShell>
			) : (
				<PublicShell state={state} title={state.brand.name}>
					<EmailPage state={state} />
				</PublicShell>
			)}
			<SignUpPrompt state={state} />
			<ScreenPicker state={state} />
		</>
	);
}

function Directory({ state }: { state: BrandsState }) {
	return (
		<div className="mx-auto max-w-6xl px-4 py-8 lg:px-6">
			<h2 className="text-lg font-semibold">Brands on Unicorn Email</h2>
			<p className="mt-1 text-sm text-muted-foreground">
				See what each brand sends. No account needed to look.
			</p>
			<CategoryChips state={state} className="mt-4" />
			<ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
				{state.visibleBrands.map((brand) => (
					<li key={brand.slug} className="flex flex-col overflow-hidden rounded-xl border">
						<button
							type="button"
							className="group flex flex-1 flex-col text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
							onClick={() => state.openBrand(brand)}
						>
							<Cover brand={brand} />
							<span className="relative -mt-6 px-4">
								<PublisherAvatar publisher={brand} className="size-12 ring-4 ring-background" />
							</span>
							<span className="grid gap-1 px-4 pt-2 pb-3">
								<span className="font-medium group-hover:underline">{brand.name}</span>
								<span className="line-clamp-2 text-sm text-muted-foreground">
									{brand.description}
								</span>
								<span className="text-xs text-muted-foreground">
									{brand.category} · {emailCount(brand.emails.length)}
								</span>
							</span>
						</button>
						<div className="px-4 pb-4">
							<FollowButton state={state} brand={brand} className="w-full" />
						</div>
					</li>
				))}
			</ul>
		</div>
	);
}

/** The latest public email in miniature, or the brand's colours when there isn't one. */
function Cover({ brand }: { brand: Brand }) {
	const latest = brand.emails[0];
	return latest ? (
		<EmailThumb email={latest} className="aspect-16/9 rounded-none border-0 border-b" />
	) : (
		<span aria-hidden="true" className={cn('block aspect-16/9 border-b', brand.art)} />
	);
}

function BrandPage({ state }: { state: BrandsState }) {
	const brand = state.brand;
	const reading = state.email && state.email.brand.slug === brand.slug ? state.email : null;
	// The page opens with no email large; the dialog shows once one is picked.
	const [open, setOpen] = useState(false);
	return (
		<div>
			<div aria-hidden="true" className={cn('h-28 md:h-36', brand.art)} />
			<div className="mx-auto max-w-6xl px-4 lg:px-6">
				<header className="-mt-10 flex flex-wrap items-end gap-4 border-b pb-6">
					<PublisherAvatar publisher={brand} className="size-20 text-lg ring-4 ring-background" />
					<div className="min-w-0 flex-1">
						<h2 className="text-2xl font-semibold">{brand.name}</h2>
						<p className="text-sm text-muted-foreground">
							{brand.category} · {brand.cadence} · {emailCount(brand.emails.length)}
						</p>
					</div>
					<FollowButton state={state} brand={brand} size="default" />
					<p className="basis-full text-sm">{brand.description}</p>
				</header>

				<div className="flex items-center justify-between gap-4 py-4">
					<Button variant="ghost" size="sm" onClick={() => state.setScreen('directory')}>
						<ArrowLeftIcon className="rtl:rotate-180" />
						All brands
					</Button>
					<p className="text-xs text-muted-foreground">{followersNote}</p>
				</div>

				{brand.emails.length === 0 ? (
					<NoPublicEmails brand={brand} className="py-16" />
				) : (
					<EmailGrid
						emails={brand.emails}
						onOpen={(email) => {
							state.openEmail(email);
							setOpen(true);
						}}
						className="pb-12"
					/>
				)}
			</div>

			<EmailDialog state={state} email={open ? reading : null} onClose={() => setOpen(false)} />
		</div>
	);
}

function EmailGrid({
	emails,
	onOpen,
	className
}: {
	emails: PublicEmail[];
	onOpen: (email: PublicEmail) => void;
	className?: string;
}) {
	return (
		<ul className={cn('grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4', className)}>
			{emails.map((email) => (
				<li key={email.id}>
					<button
						type="button"
						className="group grid w-full gap-2 rounded-md text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
						onClick={() => onOpen(email)}
					>
						<EmailThumb email={email} className="transition-shadow group-hover:shadow-md" />
						<span className="line-clamp-2 text-sm font-medium group-hover:underline">
							{email.title}
						</span>
						<span className="text-xs text-muted-foreground">{email.date}</span>
					</button>
				</li>
			))}
		</ul>
	);
}

/** One email large, over the brand page, with the brand's next and previous beside it. */
function EmailDialog({
	state,
	email,
	onClose
}: {
	state: BrandsState;
	email: PublicEmail | null;
	onClose: () => void;
}) {
	const emails = state.brand.emails;
	const index = email ? emails.findIndex((e) => e.id === email.id) : -1;
	return (
		<Dialog open={email !== null} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="flex h-[90svh] flex-col gap-0 p-0 sm:max-w-3xl">
				{email ? (
					<>
						<DialogTitle className="sr-only">{email.title}</DialogTitle>
						<DialogDescription className="sr-only">
							Public email from {email.brand.name}, {email.date}
						</DialogDescription>
						<EmailView
							state={state}
							email={email}
							showBrand={false}
							className="min-h-0 flex-1"
							headerClassName="pe-12"
							actions={
								<Button variant="outline" size="sm" onClick={() => state.openEmailPage(email)}>
									<ExternalLinkIcon />
									Open page
								</Button>
							}
						/>
						<div className="flex items-center justify-between border-t p-2">
							<Button
								variant="ghost"
								size="sm"
								disabled={index <= 0}
								onClick={() => state.openEmail(emails[index - 1])}
							>
								<ChevronLeftIcon className="rtl:rotate-180" />
								Newer
							</Button>
							<span className="text-xs text-muted-foreground tabular-nums">
								{index + 1} of {emails.length}
							</span>
							<Button
								variant="ghost"
								size="sm"
								disabled={index >= emails.length - 1}
								onClick={() => state.openEmail(emails[index + 1])}
							>
								Older
								<ChevronRightIcon className="rtl:rotate-180" />
							</Button>
						</div>
					</>
				) : null}
			</DialogContent>
		</Dialog>
	);
}

/** What a shared link opens: the email on its own, the brand above, more of theirs below. */
function EmailPage({ state }: { state: BrandsState }) {
	const brand = state.brand;
	const email = state.email ?? brand.emails[0];
	if (!email) return <NoPublicEmails brand={brand} className="py-16" />;
	const more = brand.emails.filter((e) => e.id !== email.id);
	return (
		<div className="mx-auto max-w-3xl px-4 py-6">
			<div className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
				<button
					type="button"
					className="flex min-w-0 flex-1 items-center gap-3 rounded-md text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
					onClick={() => state.openBrand(brand)}
				>
					<PublisherAvatar publisher={brand} className="size-10" />
					<span className="min-w-0">
						<span className="block truncate font-medium hover:underline">{brand.name}</span>
						<span className="block text-xs text-muted-foreground">
							{emailCount(brand.emails.length)}
						</span>
					</span>
				</button>
				<FollowButton state={state} brand={brand} />
			</div>

			<div className="mt-4 h-[75svh] overflow-hidden rounded-lg border">
				<EmailView state={state} email={email} showBrand={false} />
			</div>

			{more.length > 0 ? (
				<section aria-labelledby="more-heading" className="mt-8">
					<div className="mb-3 flex items-center justify-between">
						<h2 id="more-heading" className="font-medium">
							More from {brand.name}
						</h2>
						<CopyLinkButton state={state} email={email} />
					</div>
					<EmailGrid
						emails={more}
						onOpen={(next) => state.openEmailPage(next)}
						className="sm:grid-cols-3 lg:grid-cols-3"
					/>
				</section>
			) : null}
		</div>
	);
}
