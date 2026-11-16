'use client';

// 23 Notifications · Option 3: Asked when you follow
//
// Following a publisher ends with one question: do you want to hear when they publish? Two boxes,
// the digest and this browser, both unticked, and Not now. Later, the Account page gains a
// Notifications section: the two channels, then a table of every publisher you follow with a box
// for each channel, to change any of them at once.
//
// Mobbin references (researched through the Mobbin MCP):
// - Eventbrite — https://mobbin.com/screens/7ce4d5f5-4524-4050-914f-ff763e3340fa
//   Taken: asking about alerts straight after following, over the page you followed from.
// - AirOps — https://mobbin.com/screens/a33cf381-5620-42a5-8533-afa05089d716
//   Taken: a table with one row per thing and one column of switches per channel.
// - Intercom — https://mobbin.com/screens/2f3ff7ad-6480-4b4f-8736-5a7b7547b4ec
//   Taken: each channel named and explained once at the head of its column.
import { CheckIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { followedPublishers, suggestedPublishers } from '@/designs/mock/data';
import { BrowserNotice } from './parts/browser-notice';
import { BrowserSetting, DigestSetting } from './parts/channel-settings';
import { Controls } from './parts/controls';
import { DigestEmail } from './parts/digest-email';
import {
	contentNote,
	frequencyInfo,
	unfollowNote,
	useNotifyState,
	usesBrowser,
	usesDigest,
	withBrowser,
	withDigest,
	type NotifyState
} from './parts/notify';

type View = 'follow' | 'account' | 'email' | 'browser';

const views: { value: View; label: string }[] = [
	{ value: 'follow', label: 'Following' },
	{ value: 'account', label: 'Account' },
	{ value: 'email', label: 'Digest email' },
	{ value: 'browser', label: 'Browser notice' }
];

export default function AskedWhenYouFollow() {
	const [view, setView] = useState<View>('follow');
	return (
		<>
			<Controls value={view} onChange={setView} views={views} />
			{view === 'follow' ? <FollowAndAsk /> : null}
			{view === 'account' ? <AccountNotifications /> : null}
			{view === 'email' ? <DigestEmail /> : null}
			{view === 'browser' ? <BrowserNotice /> : null}
		</>
	);
}

const brand = suggestedPublishers[0]!;

function FollowAndAsk() {
	const state = useNotifyState('fresh');
	const [following, setFollowing] = useState(false);
	const [asking, setAsking] = useState(false);
	const [digest, setDigest] = useState(false);
	const [browser, setBrowser] = useState(false);

	const save = () => {
		if (digest) state.setDigest(true);
		if (browser) state.setBrowser(true);
		setAsking(false);
	};

	return (
		<InboxShell title="Brands">
			<div className="mx-auto grid w-full max-w-2xl gap-6 p-4 lg:p-8">
				<div className="flex flex-wrap items-center gap-4">
					<PublisherAvatar publisher={brand} className="size-16 text-lg" />
					<div className="grid min-w-0 flex-1 gap-1">
						<h1 className="text-xl font-semibold">{brand.name}</h1>
						<p className="text-sm text-muted-foreground">
							{brand.description} {brand.cadence}.
						</p>
					</div>
					<Button
						variant={following ? 'outline' : 'default'}
						onClick={() => {
							if (following) return setFollowing(false);
							setFollowing(true);
							setDigest(false);
							setBrowser(false);
							setAsking(true);
						}}
					>
						{following ? <CheckIcon /> : <PlusIcon />}
						{following ? 'Following' : 'Follow'}
					</Button>
				</div>
				{following && !asking ? (
					<p className="text-sm text-muted-foreground">
						{state.digest || state.browser
							? `You’ll hear when ${brand.name} publishes: ${[
									state.digest && 'in your daily digest',
									state.browser && 'in this browser'
								]
									.filter(Boolean)
									.join(' and ')}. Change it in Account.`
							: `Promotions from ${brand.name} arrive in your inbox. To hear when they do, use Account.`}
					</p>
				) : null}
			</div>

			<Dialog open={asking} onOpenChange={(open) => !open && setAsking(false)}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>You follow {brand.name}</DialogTitle>
						<DialogDescription>
							Their promotions arrive in your inbox. Want to hear when one does?
						</DialogDescription>
					</DialogHeader>
					<div className="grid gap-3">
						<Label className="flex items-start gap-3 rounded-md border p-3 font-normal">
							<Checkbox checked={digest} onCheckedChange={setDigest} className="mt-0.5" />
							<span className="grid gap-0.5">
								<span className="font-medium">In my email digest</span>
								<span className="text-sm text-muted-foreground">
									{frequencyInfo[state.frequency]}, listing what arrived.
								</span>
							</span>
						</Label>
						<Label className="flex items-start gap-3 rounded-md border p-3 font-normal">
							<Checkbox checked={browser} onCheckedChange={setBrowser} className="mt-0.5" />
							<span className="grid gap-0.5">
								<span className="font-medium">A browser notification</span>
								<span className="text-sm text-muted-foreground">
									On this computer, when it arrives. Your browser will ask first.
								</span>
							</span>
						</Label>
						<p className="text-xs text-muted-foreground">{contentNote}</p>
					</div>
					<DialogFooter>
						<Button variant="ghost" onClick={() => setAsking(false)}>
							Not now
						</Button>
						<Button onClick={save} disabled={!digest && !browser}>
							Notify me
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</InboxShell>
	);
}

function AccountNotifications() {
	const state = useNotifyState('set-up');
	return (
		<InboxShell title="Account">
			<div className="min-h-0 flex-1 overflow-y-auto">
				<div className="mx-auto grid w-full max-w-2xl gap-6 p-4 lg:p-8">
					<div>
						<h1 className="text-xl font-semibold">Sam Rivera</h1>
						<p className="text-sm text-muted-foreground">sam.rivera@example.com</p>
					</div>
					<Separator />
					<section aria-labelledby="notifications" className="grid gap-5">
						<header className="grid gap-0.5">
							<h2 id="notifications" className="text-base font-semibold">
								Notifications
							</h2>
							<p className="text-sm text-muted-foreground">{contentNote}</p>
						</header>
						<DigestSetting state={state} />
						<BrowserSetting state={state} />
						<PublisherTable state={state} />
					</section>
					<Separator />
					<p className="text-sm text-muted-foreground">
						Download your data and Delete your account follow here, as now.
					</p>
				</div>
			</div>
		</InboxShell>
	);
}

function PublisherTable({ state }: { state: NotifyState }) {
	return (
		<div className="grid gap-2">
			<p className="text-sm text-muted-foreground">{unfollowNote}</p>
			<div className="rounded-lg border">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Publisher</TableHead>
							<TableHead className="w-24 text-center">Digest</TableHead>
							<TableHead className="w-24 text-center">Browser</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{followedPublishers.map((publisher) => {
							const mode = state.modeOf(publisher);
							return (
								<TableRow key={publisher.slug}>
									<TableCell>
										<PublisherAvatar publisher={publisher} className="size-7" showName />
									</TableCell>
									<TableCell className="text-center">
										<Checkbox
											className="mx-auto"
											checked={usesDigest(mode)}
											disabled={!state.digest}
											onCheckedChange={(on) => state.setMode(publisher, withDigest(mode, on))}
											aria-label={`${publisher.name} in your digest`}
										/>
									</TableCell>
									<TableCell className="text-center">
										<Checkbox
											className="mx-auto"
											checked={usesBrowser(mode)}
											disabled={!state.browser}
											onCheckedChange={(on) => state.setMode(publisher, withBrowser(mode, on))}
											aria-label={`Browser notifications from ${publisher.name}`}
										/>
									</TableCell>
								</TableRow>
							);
						})}
					</TableBody>
				</Table>
			</div>
		</div>
	);
}
