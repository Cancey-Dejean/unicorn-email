'use client';

// A publisher's follow page (issue 68, design 20 option 2), at their follow link: who they are,
// one button, and their recent public emails. A visitor signs up and comes back here to confirm;
// a reader confirms at once. Following asks for consent, as everywhere else.
import { usePreloadedQuery, type Preloaded } from 'convex/react';
import { CheckIcon, MailIcon } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { FollowDialog, type Confirming } from '@/components/inbox/follow-dialog';
import { PublisherAvatar } from '@/components/inbox/publisher-avatar';
import { VerifiedMark } from '@/components/verified-mark';
import type { api } from '@/convex/_generated/api';
import { formatReceived } from '@/lib/inbox';
import { followPath } from '@/lib/follow-links';
import { FollowButton, SignUpPrompt, useFollowOnReturn, useSignedIn } from './follow-button';

export function FollowPage({
	preloaded,
	signedIn: signedInOnServer
}: {
	preloaded: Preloaded<typeof api.brands.brand>;
	signedIn: boolean;
}) {
	const page = usePreloadedQuery(preloaded);
	const signedIn = useSignedIn(signedInOnServer);
	const [confirming, setConfirming] = useState<Confirming | null>(null);
	const [signingUp, setSigningUp] = useState(false);
	const candidates = useMemo(
		() => (page ? [{ brand: page.brand, following: page.following }] : []),
		[page]
	);
	useFollowOnReturn(candidates, signedIn, setConfirming);

	if (page === null) {
		return (
			<main className="flex min-h-svh items-center justify-center p-4 text-sm text-muted-foreground">
				This brand isn’t on Unicorn Email any more.
			</main>
		);
	}
	const { brand, following, emails } = page;

	return (
		<main className="flex min-h-svh flex-col items-center bg-muted/40 px-4 py-12">
			<div className="grid w-full max-w-md gap-6 rounded-xl border bg-background p-6 shadow-sm">
				<div className="grid justify-items-center gap-2 text-center">
					<PublisherAvatar name={brand.name} className="size-14" />
					<h1 className="flex items-center gap-1.5 text-xl font-semibold">
						{brand.name}
						{brand.verified ? <VerifiedMark /> : null}
					</h1>
					<p className="text-sm text-muted-foreground">{brand.description}</p>
					<p className="text-xs text-muted-foreground">
						{[brand.category, brand.cadence].filter(Boolean).join(' · ')}
					</p>
				</div>
				{following ? (
					<p className="flex items-center justify-center gap-2 rounded-md border p-3 text-sm">
						<CheckIcon className="size-4 text-emerald-700 dark:text-emerald-400" />
						You follow {brand.name}. Their promotions arrive in your inbox.
					</p>
				) : (
					<div className="grid gap-2">
						<FollowButton
							name={brand.name}
							signedIn={signedIn}
							following={following}
							size="lg"
							onClick={() =>
								signedIn
									? setConfirming({ publisher: brand, action: 'follow' })
									: setSigningUp(true)
							}
						/>
						{signedIn ? null : (
							<p className="text-center text-xs text-muted-foreground">
								Free. Make an account, then you’re back here to confirm.
							</p>
						)}
					</div>
				)}
				{emails.length ? (
					<section aria-labelledby="recent" className="grid gap-2">
						<h2 id="recent" className="text-xs font-medium text-muted-foreground">
							Recent emails
						</h2>
						<ul className="divide-y rounded-md border text-sm">
							{emails.slice(0, 3).map((email) => (
								<li key={email._id}>
									<Link
										href={`/brands/${brand.slug}/${email._id}`}
										className="flex items-center gap-2 p-3 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
									>
										<MailIcon className="size-4 shrink-0 text-muted-foreground" />
										<span className="min-w-0 flex-1 truncate">{email.title}</span>
										<span className="text-xs text-muted-foreground">
											{formatReceived(email.publishedAt)}
										</span>
									</Link>
								</li>
							))}
						</ul>
					</section>
				) : null}
			</div>
			<p className="mt-4 text-xs text-muted-foreground">
				<Link href="/" className="underline-offset-4 hover:underline">
					Unicorn Email
				</Link>{' '}
				· promotions you chose, in one inbox
			</p>
			<FollowDialog
				confirming={confirming}
				source="follow_link"
				onClose={() => setConfirming(null)}
			/>
			<SignUpPrompt
				brand={signingUp ? brand : null}
				returnTo={followPath(brand.slug)}
				onClose={() => setSigningUp(false)}
			/>
		</main>
	);
}
