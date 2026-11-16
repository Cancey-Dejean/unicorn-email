'use client';

// A browser notification as the operating system shows it, in the corner over whatever the
// subscriber is doing: who sent it and the promotion's name, nothing more. Clicking it opens the
// promotion in the inbox. Shown over a blank desktop so it reads as outside the app.
import { BellIcon } from 'lucide-react';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { digestItems } from './notify';

export function BrowserNotice() {
	const item = digestItems[0]!;
	return (
		<main className="relative min-h-svh bg-gradient-to-br from-slate-300 to-slate-500 p-4 dark:from-slate-800 dark:to-slate-950">
			<p className="sr-only">A browser notification, as your computer shows it</p>
			<div className="ms-auto grid w-full max-w-sm gap-2 rounded-2xl bg-white/90 p-3 text-neutral-900 shadow-xl backdrop-blur">
				<div className="flex items-center gap-1.5 text-xs text-neutral-500">
					<BellIcon className="size-3.5" aria-hidden="true" />
					<span>Unicorn Email · unicornemail.com</span>
					<span className="ms-auto">now</span>
				</div>
				<a href="#read" className="flex items-center gap-3">
					<PublisherAvatar publisher={item.publisher} className="size-10" />
					<span className="grid min-w-0 gap-0.5 text-sm">
						<span className="font-semibold">{item.publisher.name}</span>
						<span className="truncate">{item.title}</span>
					</span>
				</a>
			</div>
		</main>
	);
}
