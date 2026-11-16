'use client';

// Where a shared link lands, used by options 2 and 3: one screen whose only job is following.
// A visitor signs up and comes back to the consent step; a signed-in reader sees it at once.
import { CheckIcon, MailIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { publisher, recentEmails } from './share';

export type Visitor = 'new' | 'reader';

export function FollowPage({ visitor }: { visitor: Visitor }) {
	const [step, setStep] = useState<'start' | 'consent' | 'following'>('start');
	return (
		<main className="flex min-h-svh flex-col items-center bg-muted/40 px-4 py-12">
			<div className="grid w-full max-w-md gap-6 rounded-xl border bg-background p-6 shadow-sm">
				<div className="grid justify-items-center gap-2 text-center">
					<PublisherAvatar publisher={publisher} className="size-14" />
					<h1 className="text-xl font-semibold">{publisher.name}</h1>
					<p className="text-sm text-muted-foreground">{publisher.description}</p>
					<p className="text-xs text-muted-foreground">
						{publisher.category} · {publisher.cadence}
					</p>
				</div>
				{step === 'following' ? (
					<p className="flex items-center justify-center gap-2 rounded-md border p-3 text-sm">
						<CheckIcon className="size-4 text-emerald-700 dark:text-emerald-400" />
						You follow {publisher.name}. Their next promotion lands in your inbox.
					</p>
				) : step === 'consent' ? (
					<div className="grid gap-3 rounded-md border p-4 text-sm">
						<p className="font-medium">Follow {publisher.name}?</p>
						<p className="text-muted-foreground">
							Their promotions arrive in your Unicorn Email inbox, not your email. Unfollow any
							time; what you already got stays.
						</p>
						<div className="flex gap-2">
							<Button onClick={() => setStep('following')}>Follow</Button>
							<Button variant="ghost" onClick={() => setStep('start')}>
								Not now
							</Button>
						</div>
					</div>
				) : (
					<div className="grid gap-2">
						<Button size="lg" onClick={() => setStep('consent')}>
							{visitor === 'new'
								? `Sign up to follow ${publisher.name}`
								: `Follow ${publisher.name}`}
						</Button>
						{visitor === 'new' ? (
							<p className="text-center text-xs text-muted-foreground">
								Free. Make an account, then you’re back here to confirm.
							</p>
						) : null}
					</div>
				)}
				<section aria-labelledby="recent" className="grid gap-2">
					<h2 id="recent" className="text-xs font-medium text-muted-foreground">
						Recent emails
					</h2>
					<ul className="divide-y rounded-md border text-sm">
						{recentEmails.map((email) => (
							<li key={email.title} className="flex items-center gap-2 p-3">
								<MailIcon className="size-4 shrink-0 text-muted-foreground" />
								<span className="min-w-0 flex-1 truncate">{email.title}</span>
								<span className="text-xs text-muted-foreground">{email.sentOn}</span>
							</li>
						))}
					</ul>
				</section>
			</div>
			<p className="mt-4 text-xs text-muted-foreground">
				Unicorn Email · promotions you chose, in one inbox
			</p>
		</main>
	);
}
