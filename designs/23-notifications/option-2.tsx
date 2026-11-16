'use client';

// 23 Notifications · Option 2: A bell on each subscription
//
// No new page: each row in Subscriptions gains a bell beside its follow switch, a menu of what
// that publisher may notify you by. Choosing one whose channel is off turns it on; the first time
// that's the browser, a short note says what's coming before the browser asks. How often the
// digest comes, and switching either channel off, is in Notification settings above the list.
//
// Mobbin references (researched through the Mobbin MCP):
// - Campsite — https://mobbin.com/screens/630d697e-38e2-4c5c-9608-68eb1ffb5c98
//   Taken: a bell beside Joined on each channel row, opening that channel's notification choices.
// - Slack — https://mobbin.com/screens/2b4ce17d-4c08-4230-aea5-9266b7bc5493
//   Taken: each choice in the menu with a line saying what it means.
// - hilos — https://mobbin.com/screens/8e09c2a5-98e3-444f-bcf2-f88ba533ca1f
//   Taken: saying what notifications are for, and that the browser asks next, before it asks.
import { BellRingIcon, Settings2Icon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { followedPublishers, type Publisher } from '@/designs/mock/data';
import { BrowserNotice } from './parts/browser-notice';
import { BrowserSetting, DigestSetting } from './parts/channel-settings';
import { Controls } from './parts/controls';
import { DigestEmail } from './parts/digest-email';
import { ModeMenu } from './parts/mode-menu';
import {
	contentNote,
	modeInfo,
	unfollowNote,
	useNotifyState,
	usesBrowser,
	usesDigest,
	type Mode
} from './parts/notify';

type View = 'fresh' | 'set-up' | 'email' | 'browser';

const views: { value: View; label: string }[] = [
	{ value: 'fresh', label: 'First visit' },
	{ value: 'set-up', label: 'Set up' },
	{ value: 'email', label: 'Digest email' },
	{ value: 'browser', label: 'Browser notice' }
];

export default function BellOnEachSubscription() {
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
			<Subscriptions key={view} start={view} />
		</>
	);
}

function Subscriptions({ start }: { start: 'fresh' | 'set-up' }) {
	const state = useNotifyState(start);
	const [settings, setSettings] = useState(false);
	const [asking, setAsking] = useState<{ publisher: Publisher; mode: Mode } | null>(null);

	const choose = (publisher: Publisher, mode: Mode) => {
		if (usesBrowser(mode) && state.permission === 'default') {
			setAsking({ publisher, mode });
			return;
		}
		if (usesDigest(mode)) state.setDigest(true);
		if (usesBrowser(mode)) state.setBrowser(true);
		state.setMode(publisher, mode);
	};

	return (
		<InboxShell
			title="Subscriptions"
			actions={
				<Button size="sm" variant="outline" onClick={() => setSettings(true)}>
					<Settings2Icon />
					Notification settings
				</Button>
			}
		>
			<div className="min-h-0 flex-1 overflow-y-auto">
				<div className="mx-auto max-w-3xl px-4 py-8">
					<h2 className="text-lg font-semibold">Publishers you follow</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						Use the bell to hear when one publishes. {unfollowNote}
					</p>
					<ul className="mt-6 divide-y rounded-lg border">
						{followedPublishers.map((publisher) => {
							const mode = state.modeOf(publisher);
							return (
								<li key={publisher.slug} className="flex items-center gap-3 p-3">
									<PublisherAvatar publisher={publisher} className="size-10" />
									<div className="min-w-0 flex-1 text-sm">
										<p className="truncate font-medium">{publisher.name}</p>
										<p className="truncate text-muted-foreground">
											{mode === 'off'
												? publisher.cadence
												: `${publisher.cadence} · ${modeInfo[mode].label.toLowerCase()}`}
										</p>
									</div>
									<ModeMenu
										compact
										name={publisher.name}
										mode={mode}
										onMode={(next) => choose(publisher, next)}
									/>
									<span className="text-sm text-muted-foreground max-sm:sr-only">Following</span>
									<Switch checked aria-label={`Follow ${publisher.name}`} />
								</li>
							);
						})}
					</ul>
				</div>
			</div>

			<Dialog open={settings} onOpenChange={setSettings}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Notification settings</DialogTitle>
						<DialogDescription>{contentNote}</DialogDescription>
					</DialogHeader>
					<DigestSetting state={state} />
					<Separator />
					<BrowserSetting state={state} />
					<DialogFooter>
						<Button onClick={() => setSettings(false)}>Done</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			<BeforeTheBrowserAsks
				asking={asking}
				onDone={(allowed) => {
					if (asking && allowed) {
						if (usesDigest(asking.mode)) state.setDigest(true);
						state.setBrowser(true);
						state.setMode(asking.publisher, asking.mode);
					}
					setAsking(null);
				}}
			/>
		</InboxShell>
	);
}

function BeforeTheBrowserAsks({
	asking,
	onDone
}: {
	asking: { publisher: Publisher; mode: Mode } | null;
	onDone: (allowed: boolean) => void;
}) {
	return (
		<Dialog open={asking !== null} onOpenChange={(open) => !open && onDone(false)}>
			<DialogContent className="sm:max-w-sm">
				<DialogHeader className="items-center text-center">
					<BellRingIcon className="size-8 text-muted-foreground" aria-hidden="true" />
					<DialogTitle>Know when {asking?.publisher.name} publishes</DialogTitle>
					<DialogDescription>
						A notice on this computer with the promotion’s name, nothing more. Your browser will ask
						next; you can turn it off here any time.
					</DialogDescription>
				</DialogHeader>
				<DialogFooter className="sm:flex-col">
					<Button onClick={() => onDone(true)}>Turn them on</Button>
					<Button variant="ghost" onClick={() => onDone(false)}>
						Maybe later
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
