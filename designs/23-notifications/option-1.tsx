'use client';

// 23 Notifications · Option 1: One Notifications page
//
// Notifications in the user menu opens one page: the email digest and browser notifications as
// two switches at the top, then every publisher you follow with a menu saying which of the two it
// uses. Everything starts off. Turning a publisher off leaves it followed, and the page says so.
//
// Mobbin references (researched through the Mobbin MCP):
// - Later — https://mobbin.com/screens/8b195bbf-955e-4fdc-84a3-a6f9def55c95
//   Taken: Email and Push as two plain sections of switches on one settings page.
// - Digg — https://mobbin.com/screens/9d65130e-3cdc-4e42-92f0-892ed535606a
//   Taken: general switches first, then each community with its own None / In app / Push menu.
// - Vanta — https://mobbin.com/screens/a72333eb-ec02-4b30-9e23-bfc794ddfbce
//   Taken: a digest switch that, once on, offers how often to send it.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { followedPublishers } from '@/designs/mock/data';
import { BrowserNotice } from './parts/browser-notice';
import { BrowserSetting, DigestSetting } from './parts/channel-settings';
import { Controls } from './parts/controls';
import { DigestEmail } from './parts/digest-email';
import { ModeMenu } from './parts/mode-menu';
import { contentNote, unfollowNote, useNotifyState, type NotifyState } from './parts/notify';

type View = 'fresh' | 'set-up' | 'blocked' | 'email' | 'browser';

const views: { value: View; label: string }[] = [
	{ value: 'fresh', label: 'First visit' },
	{ value: 'set-up', label: 'Set up' },
	{ value: 'blocked', label: 'Browser blocked' },
	{ value: 'email', label: 'Digest email' },
	{ value: 'browser', label: 'Browser notice' }
];

export default function OneNotificationsPage() {
	const [view, setView] = useState<View>('fresh');
	const controls = <Controls value={view} onChange={setView} views={views} />;
	if (view === 'email' || view === 'browser') {
		return (
			<>
				{controls}
				{view === 'email' ? <DigestEmail /> : <BrowserNotice />}
			</>
		);
	}
	return (
		<>
			{controls}
			<NotificationsPage key={view} view={view} />
		</>
	);
}

function NotificationsPage({ view }: { view: 'fresh' | 'set-up' | 'blocked' }) {
	const state = useNotifyState(view);
	return (
		<InboxShell title="Notifications">
			<div className="min-h-0 flex-1 overflow-y-auto">
				<div className="mx-auto grid w-full max-w-2xl gap-6 p-4 lg:p-8">
					<header className="grid gap-1">
						<h1 className="text-xl font-semibold">Notifications</h1>
						<p className="text-sm text-muted-foreground">
							Hear when a promotion arrives, by email or in your browser. {contentNote}
						</p>
					</header>
					<Separator />
					<DigestSetting state={state} />
					<Separator />
					<BrowserSetting state={state} />
					<Separator />
					<Publishers state={state} />
				</div>
			</div>
		</InboxShell>
	);
}

function Publishers({ state }: { state: NotifyState }) {
	const anyChannel = state.digest || state.browser;
	return (
		<section aria-labelledby="by-publisher" className="grid gap-3">
			<div className="flex flex-wrap items-end justify-between gap-2">
				<div className="grid gap-0.5">
					<h2 id="by-publisher" className="text-sm font-medium">
						Publishers you follow
					</h2>
					<p className="text-sm text-muted-foreground">{unfollowNote}</p>
				</div>
				<Button size="sm" variant="ghost" onClick={() => state.setAll('both')}>
					Turn on for all
				</Button>
			</div>
			{anyChannel ? null : (
				<p className="rounded-md bg-muted p-3 text-sm">
					Turn on the digest or browser notifications above for these to take effect.
				</p>
			)}
			<ul className="divide-y rounded-lg border">
				{followedPublishers.map((publisher) => (
					<li key={publisher.slug} className="flex items-center gap-3 p-3">
						<PublisherAvatar publisher={publisher} className="size-9" />
						<div className="min-w-0 flex-1 text-sm">
							<p className="truncate font-medium">{publisher.name}</p>
							<p className="truncate text-muted-foreground">{publisher.cadence}</p>
						</div>
						<ModeMenu
							name={publisher.name}
							mode={state.modeOf(publisher)}
							onMode={(mode) => state.setMode(publisher, mode)}
						/>
					</li>
				))}
			</ul>
		</section>
	);
}
