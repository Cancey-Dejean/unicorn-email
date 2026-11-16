'use client';

// The digest email, as the subscriber's mail app shows it (Medium Daily Digest, through Proton):
// a short list of what arrived, each a publisher, a promotion's name and when, linking to it in
// the Unicorn Email inbox. Nothing of the promotion itself is in it. React Email through Resend
// from digest@unicornemail.com, with no open or click tracking; light whatever the theme, as most
// mail apps show it.
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import {
	digestItems,
	digestSender,
	frequencyInfo,
	subscriberEmail,
	type Frequency
} from './notify';

export function DigestEmail({ frequency = 'daily' }: { frequency?: Frequency }) {
	const count = digestItems.length;
	return (
		<main className="min-h-svh bg-neutral-100 p-4 text-neutral-900 md:p-8">
			<div className="mx-auto grid max-w-xl gap-4">
				<dl className="grid grid-cols-[4rem_1fr] gap-x-2 gap-y-1 rounded-lg bg-white p-4 text-sm shadow-sm">
					<dt className="text-neutral-500">From</dt>
					<dd>{digestSender}</dd>
					<dt className="text-neutral-500">To</dt>
					<dd>{subscriberEmail}</dd>
					<dt className="text-neutral-500">Subject</dt>
					<dd className="font-medium">
						{count} new promotions from {digestItems[0]!.publisher.name} and others
					</dd>
				</dl>
				<article className="grid gap-6 rounded-lg bg-white px-6 py-8 shadow-sm">
					<header className="grid gap-1">
						<p className="text-xs font-medium tracking-wide text-neutral-500 uppercase">
							Your {frequency} digest
						</p>
						<h1 className="text-xl font-semibold">{count} new promotions in your inbox</h1>
					</header>
					<ul className="divide-y divide-neutral-200 border-y border-neutral-200">
						{digestItems.map((item) => (
							<li key={item.title}>
								<a href="#read" className="flex items-center gap-3 py-3">
									<PublisherAvatar publisher={item.publisher} className="size-9" />
									<span className="grid min-w-0 flex-1 gap-0.5 text-sm">
										<span className="text-neutral-500">{item.publisher.name}</span>
										<span className="truncate font-medium">{item.title}</span>
									</span>
									<span className="shrink-0 text-xs text-neutral-500">{item.when}</span>
								</a>
							</li>
						))}
					</ul>
					<a
						href="#inbox"
						className="justify-self-start rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white"
					>
						Open your inbox
					</a>
					<p className="text-xs leading-5 text-neutral-500">
						You get this {frequencyInfo[frequency].toLowerCase()} because you turned on the digest
						for these publishers. It only lists what arrived; read them in Unicorn Email.{' '}
						<a href="#settings" className="underline">
							Change what’s in it
						</a>{' '}
						or{' '}
						<a href="#off" className="underline">
							turn the digest off
						</a>
						. Neither unfollows anyone.
					</p>
				</article>
			</div>
		</main>
	);
}
