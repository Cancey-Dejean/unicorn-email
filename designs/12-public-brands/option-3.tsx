'use client';

// 12 Public brands · Option 3: The latest emails first
//
// Brands leads with what they send: a row of brands to follow, then every brand's latest public
// emails as one feed, by month. A brand opens as a dated list of its emails, each opening in
// place. A shared link opens the email as a reading page, with the brand's next and previous
// under it.
//
// Mobbin references (researched through the Mobbin MCP):
// - Telescope — https://mobbin.com/screens/3e78595c-5b7f-4982-b8e0-36b53b977952
//   Taken: a short row of people to subscribe to, each with a name, a line and one button.
// - Substack — https://mobbin.com/screens/b9d8ba56-a6af-49a0-bb86-9f267ee5674c
//   Taken: a feed of posts across publications, the source above each title and a picture beside it.
// - Canny — https://mobbin.com/screens/7cde0c8b-5a1f-447e-ad5c-4fe0fef9f807
//   Taken: entries down a page with the date in its own column and each entry opening in place.
// - Plane — https://mobbin.com/screens/f6e00ee6-635c-41d4-b762-1876fc7ec11f
//   Taken: publishing to the web as one switch, with a line saying anyone with the link can see it.
import { ArrowLeftIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { CategoryChips, NoPublicEmails } from './parts/brand-bits';
import {
	emailCount,
	emailFrameTitle,
	followersNote,
	publicEmails,
	type PublicEmail
} from './parts/brands-data';
import { useBrands, type BrandsState } from './parts/brands-state';
import { CopyLinkButton, EmailThumb } from './parts/email-view';
import { FollowButton, SignUpPrompt } from './parts/follow-button';
import { PublicShell } from './parts/public-shell';
import { ScreenPicker } from './parts/screen-picker';
import { StudioVisibility } from './parts/studio-visibility';

export default function LatestEmailsFirst() {
	const state = useBrands();
	return (
		<>
			{state.screen === 'studio' ? (
				<StudioVisibility state={state} kind="switch" />
			) : state.screen === 'directory' ? (
				<PublicShell state={state} title="Brands">
					<Feed state={state} />
				</PublicShell>
			) : state.screen === 'brand' ? (
				<PublicShell state={state} title={state.brand.name}>
					<BrandPage state={state} />
				</PublicShell>
			) : (
				<PublicShell state={state} title={state.brand.name}>
					<ReadingPage state={state} />
				</PublicShell>
			)}
			<SignUpPrompt state={state} />
			<ScreenPicker state={state} />
		</>
	);
}

/** Emails grouped under their month, in order. */
const byMonth = (emails: PublicEmail[]) => {
	const months: { month: string; emails: PublicEmail[] }[] = [];
	for (const email of emails) {
		const last = months.at(-1);
		if (last?.month === email.month) last.emails.push(email);
		else months.push({ month: email.month, emails: [email] });
	}
	return months;
};

function Feed({ state }: { state: BrandsState }) {
	const slugs = new Set(state.visibleBrands.map((b) => b.slug));
	const emails = publicEmails.filter((e) => slugs.has(e.brand.slug));
	return (
		<div className="mx-auto max-w-3xl px-4 py-8">
			<h2 className="text-lg font-semibold">Brands on Unicorn Email</h2>
			<p className="mt-1 text-sm text-muted-foreground">
				The latest from every brand, open to anyone. Follow one to get all of it in your inbox.
			</p>
			<CategoryChips state={state} className="mt-4" />

			<ul aria-label="Brands" className="-mx-4 mt-4 flex gap-3 overflow-x-auto px-4 pb-2">
				{state.visibleBrands.map((brand) => (
					<li
						key={brand.slug}
						className="grid w-40 shrink-0 justify-items-center gap-2 rounded-lg border p-3 text-center"
					>
						<button
							type="button"
							className="grid justify-items-center gap-1 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
							onClick={() => state.openBrand(brand)}
						>
							<PublisherAvatar publisher={brand} className="size-12" />
							<span className="line-clamp-1 text-sm font-medium hover:underline">{brand.name}</span>
							<span className="text-xs text-muted-foreground">
								{emailCount(brand.emails.length)}
							</span>
						</button>
						<FollowButton state={state} brand={brand} className="w-full" />
					</li>
				))}
			</ul>

			{byMonth(emails).map(({ month, emails: inMonth }) => (
				<section key={month} aria-labelledby={`month-${month}`} className="mt-6">
					<h3
						id={`month-${month}`}
						className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
					>
						{month}
					</h3>
					<ul className="divide-y">
						{inMonth.map((email) => (
							<li key={email.id}>
								<button
									type="button"
									className="group flex w-full gap-4 rounded-md py-4 text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
									onClick={() => state.openEmailPage(email)}
								>
									<span className="min-w-0 flex-1">
										<span className="flex items-center gap-2 text-xs text-muted-foreground">
											<PublisherAvatar publisher={email.brand} className="size-5" />
											<span className="font-medium text-foreground">{email.brand.name}</span>
											<span aria-hidden="true">·</span>
											{email.date}
										</span>
										<span className="mt-1 block font-semibold group-hover:underline">
											{email.title}
										</span>
										<span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">
											{email.preheader}
										</span>
									</span>
									<EmailThumb email={email} className="w-20 shrink-0 sm:w-24" />
								</button>
							</li>
						))}
					</ul>
				</section>
			))}
		</div>
	);
}

function BrandPage({ state }: { state: BrandsState }) {
	const brand = state.brand;
	// One email open in place at a time; the page starts with the newest open.
	const [openId, setOpenId] = useState<string | null>(brand.emails[0]?.id ?? null);
	return (
		<div className="mx-auto max-w-4xl px-4 py-6">
			<Button
				variant="ghost"
				size="sm"
				className="-ms-2"
				onClick={() => state.setScreen('directory')}
			>
				<ArrowLeftIcon className="rtl:rotate-180" />
				Brands
			</Button>
			<header className="mt-4 flex flex-wrap items-center gap-4 border-b pb-6">
				<PublisherAvatar publisher={brand} className="size-16" />
				<div className="min-w-0 flex-1">
					<h2 className="text-2xl font-semibold">{brand.name}</h2>
					<p className="text-sm text-muted-foreground">
						{brand.category} · {brand.cadence}
					</p>
				</div>
				<FollowButton state={state} brand={brand} size="default" />
				<p className="basis-full text-sm">{brand.description}</p>
				<p className="basis-full text-xs text-muted-foreground">{followersNote}</p>
			</header>

			{brand.emails.length === 0 ? (
				<NoPublicEmails brand={brand} className="py-16" />
			) : (
				<ol aria-label={`Public emails from ${brand.name}`}>
					{brand.emails.map((email) => {
						const open = openId === email.id;
						return (
							<li
								key={email.id}
								className="grid gap-2 border-b py-6 md:grid-cols-[8rem_minmax(0,1fr)]"
							>
								<p className="text-sm text-muted-foreground">{email.date}</p>
								<div className="min-w-0">
									<h3 className="text-lg font-semibold">{email.title}</h3>
									<p className="mt-1 text-sm text-muted-foreground">{email.preheader}</p>
									<div className="mt-3 flex flex-wrap gap-2">
										<Button
											variant={open ? 'secondary' : 'outline'}
											size="sm"
											aria-expanded={open}
											aria-controls={`email-${email.id}`}
											onClick={() => setOpenId(open ? null : email.id)}
										>
											<ChevronDownIcon
												className={open ? 'rotate-180 motion-safe:transition-transform' : ''}
											/>
											{open ? 'Close' : 'Read'}
										</Button>
										<CopyLinkButton state={state} email={email} />
									</div>
									{open ? (
										<div
											id={`email-${email.id}`}
											className="mt-4 h-[70svh] overflow-hidden rounded-lg border"
										>
											<PromotionFrame promotion={email.promotion} title={emailFrameTitle(email)} />
										</div>
									) : null}
								</div>
							</li>
						);
					})}
				</ol>
			)}
		</div>
	);
}

/** What a shared link opens: one email to read, with the brand's next and previous under it. */
function ReadingPage({ state }: { state: BrandsState }) {
	const brand = state.brand;
	const email = state.email ?? brand.emails[0];
	if (!email) return <NoPublicEmails brand={brand} className="py-16" />;
	const index = brand.emails.findIndex((e) => e.id === email.id);
	const newer = brand.emails[index - 1];
	const older = brand.emails[index + 1];
	return (
		<article className="mx-auto max-w-3xl px-4 py-6">
			<p className="text-sm text-muted-foreground">{email.date}</p>
			<h2 className="mt-1 text-2xl font-semibold">{email.title}</h2>
			<div className="mt-4 flex flex-wrap items-center gap-3">
				<button
					type="button"
					className="flex min-w-0 flex-1 items-center gap-2 rounded-md text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
					onClick={() => state.openBrand(brand)}
				>
					<PublisherAvatar publisher={brand} className="size-8" />
					<span className="truncate font-medium hover:underline">{brand.name}</span>
				</button>
				<CopyLinkButton state={state} email={email} />
				<FollowButton state={state} brand={brand} />
			</div>
			<div className="mt-4 h-[75svh] overflow-hidden rounded-lg border">
				<PromotionFrame key={email.id} promotion={email.promotion} title={emailFrameTitle(email)} />
			</div>
			<nav aria-label={`More from ${brand.name}`} className="mt-6 grid gap-3 sm:grid-cols-2">
				{newer ? (
					<Button
						variant="outline"
						className="h-auto justify-start py-3 text-start whitespace-normal"
						onClick={() => state.openEmailPage(newer)}
					>
						<ChevronLeftIcon className="rtl:rotate-180" />
						<span>
							<span className="block text-xs text-muted-foreground">Newer</span>
							{newer.title}
						</span>
					</Button>
				) : (
					<span />
				)}
				{older ? (
					<Button
						variant="outline"
						className="h-auto justify-end py-3 text-end whitespace-normal"
						onClick={() => state.openEmailPage(older)}
					>
						<span>
							<span className="block text-xs text-muted-foreground">Older</span>
							{older.title}
						</span>
						<ChevronRightIcon className="rtl:rotate-180" />
					</Button>
				) : null}
			</nav>
		</article>
	);
}
