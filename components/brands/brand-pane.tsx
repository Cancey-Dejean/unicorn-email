'use client';

// A brand's page (issue 167), from design 12's pick: like the inbox, its details, Follow and
// the line for followers down the left, then its public emails, newest first; the chosen email
// in the reading pane beside them. Each email has its own address, which opens this page with
// it chosen. On phones the list and the email take turns: a shared link starts on the email.
import { usePreloadedQuery, type Preloaded } from 'convex/react';
import { ArrowLeftIcon, MailIcon } from 'lucide-react';
import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import { useMemo, useState } from 'react';
import { FollowDialog, type Confirming } from '@/components/inbox/follow-dialog';
import { PublisherAvatar } from '@/components/inbox/publisher-avatar';
import { Button } from '@/components/ui/button';
import { VerifiedMark } from '@/components/verified-mark';
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle
} from '@/components/ui/empty';
import type { api } from '@/convex/_generated/api';
import { emailPath, followersNote, formatSent } from '@/lib/brands';
import { cn } from '@/lib/utils';
import { FollowButton, SignUpPrompt, useFollowOnReturn, useSignedIn } from './follow-button';

type BrandPage = NonNullable<ReturnType<typeof usePreloadedQuery<typeof api.brands.brand>>>;

export function BrandPane({
	preloaded,
	signedIn,
	children
}: {
	preloaded: Preloaded<typeof api.brands.brand>;
	signedIn: boolean;
	/** The reading pane: the chosen email. */
	children: React.ReactNode;
}) {
	const page = usePreloadedQuery(preloaded);
	// The email's own address names it; the brand's address shows its newest.
	const linked = useSelectedLayoutSegment();
	if (page === null) return <Gone />;
	const chosen = linked ?? page.emails[0]?._id ?? null;

	return (
		<div className="flex min-h-0 flex-1">
			<div
				className={cn(
					'flex w-full shrink-0 flex-col overflow-y-auto md:w-80 md:border-e',
					linked !== null && 'max-md:hidden'
				)}
			>
				<BrandDetails page={page} signedIn={signedIn} />
				{page.emails.length === 0 ? (
					<Empty>
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<MailIcon />
							</EmptyMedia>
							<EmptyTitle>No public emails yet</EmptyTitle>
							<EmptyDescription>
								{page.brand.name} hasn’t made any emails public. Follow them to get what they send.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				) : (
					<ul aria-label={`Public emails from ${page.brand.name}`} className="p-2">
						{page.emails.map((email) => (
							<li key={email._id}>
								<Link
									href={emailPath(page.brand.slug, email._id)}
									scroll={false}
									className="block rounded-md p-3 text-sm outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-accent"
									aria-current={chosen === email._id ? 'page' : undefined}
								>
									<span className="flex items-baseline gap-2">
										<span className="min-w-0 flex-1 truncate font-medium">{email.title}</span>
										<time
											dateTime={new Date(email.publishedAt).toISOString()}
											className="shrink-0 text-xs text-muted-foreground"
										>
											{formatSent(email.publishedAt)}
										</time>
									</span>
									<span className="mt-0.5 line-clamp-2 block text-muted-foreground">
										{email.preheader}
									</span>
								</Link>
							</li>
						))}
					</ul>
				)}
			</div>

			<div className={cn('flex min-w-0 flex-1 flex-col', linked === null && 'max-md:hidden')}>
				{linked !== null ? (
					<Button
						variant="ghost"
						size="sm"
						className="m-2 self-start md:hidden"
						nativeButton={false}
						render={<Link href={`/brands/${page.brand.slug}`} />}
					>
						<ArrowLeftIcon className="rtl:rotate-180" />
						{page.brand.name}
					</Button>
				) : null}
				{children}
			</div>
		</div>
	);
}

function BrandDetails({
	page,
	signedIn: signedInOnServer
}: {
	page: BrandPage;
	signedIn: boolean;
}) {
	const { brand, following } = page;
	const signedIn = useSignedIn(signedInOnServer);
	const [confirming, setConfirming] = useState<Confirming | null>(null);
	const [signingUp, setSigningUp] = useState(false);
	const candidates = useMemo(() => [{ brand, following }], [brand, following]);
	useFollowOnReturn(candidates, signedIn, setConfirming);

	return (
		<header className="grid gap-3 border-b p-4">
			<Button
				variant="ghost"
				size="sm"
				className="-ms-2 justify-self-start"
				nativeButton={false}
				render={<Link href="/brands" />}
			>
				<ArrowLeftIcon className="rtl:rotate-180" />
				Brands
			</Button>
			<div className="flex items-center gap-3">
				<PublisherAvatar name={brand.name} className="size-14" />
				<div className="min-w-0">
					<h2 className="flex min-w-0 items-center gap-1.5 text-lg font-semibold">
						<span className="truncate">{brand.name}</span>
						{brand.verified ? <VerifiedMark label /> : null}
					</h2>
					<p className="text-sm text-muted-foreground">
						{[brand.category, brand.cadence].filter(Boolean).join(' · ')}
					</p>
				</div>
			</div>
			<p className="text-sm">{brand.description}</p>
			<div className="justify-self-start">
				<FollowButton
					name={brand.name}
					signedIn={signedIn}
					following={following}
					onClick={() =>
						signedIn
							? setConfirming({ publisher: brand, action: following ? 'unfollow' : 'follow' })
							: setSigningUp(true)
					}
				/>
			</div>
			<p className="text-xs text-muted-foreground">{followersNote}</p>
			<FollowDialog
				confirming={confirming}
				source="publisher_page"
				onClose={() => setConfirming(null)}
			/>
			<SignUpPrompt
				brand={signingUp ? brand : null}
				returnTo={`/brands/${brand.slug}`}
				onClose={() => setSigningUp(false)}
			/>
		</header>
	);
}

/** The brand stopped being public while the page was open (suspended, say). */
function Gone() {
	return (
		<Empty className="flex-1">
			<EmptyHeader>
				<EmptyTitle>This brand isn’t on Unicorn Email any more</EmptyTitle>
				<EmptyDescription>
					<Link href="/brands" className="underline">
						See all brands
					</Link>
				</EmptyDescription>
			</EmptyHeader>
		</Empty>
	);
}
