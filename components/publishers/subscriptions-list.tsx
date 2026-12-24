'use client';

// Subscriptions from the chosen design (04, filter chips, toggle list, card grid): the publishers
// the subscriber follows, and those they unfollowed whose promotions are still in the inbox, as
// rows with an on / off switch. Both directions go through the consent dialog. Each followed row
// has a bell (issue 71, design 23 option 2): what that publisher may notify them by. A muted
// publisher (issue 72, muted from the inbox) says so, with Unmute beside it. A brand that lists
// topics (issue 79, design 33 option 1) has a button to ask for only some of them.
import { useMutation, useQuery } from 'convex/react';
import { UsersIcon, Volume2Icon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { FollowDialog, unfollowNote, type Confirming } from '@/components/inbox/follow-dialog';
import { PublisherAvatar } from '@/components/inbox/publisher-avatar';
import { StateMessage } from '@/components/inbox/states';
import { BeforeBrowserAsks } from '@/components/notifications/before-browser-asks';
import { browserProblem } from '@/components/notifications/notification-settings';
import { NotifyMenu, notifyInfo, type NotifyChoice } from '@/components/notifications/notify-menu';
import { useBrowserPush } from '@/components/notifications/use-browser-push';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { formatReceived } from '@/lib/inbox';
import { timeZone } from '@/lib/push';
import { TopicsButton, TopicsPanel } from './subscription-topics';

const noFollows = {
	icon: UsersIcon,
	title: 'You don’t follow any publishers yet',
	description: 'Follow brands in Brands and their promotions arrive in your inbox.'
};

export function SubscriptionsList() {
	const rows = useQuery(api.subscriptions.overview);
	const [confirming, setConfirming] = useState<Confirming | null>(null);
	const setMode = useMutation(api.notifications.setPublisherMode);
	const setMuted = useMutation(api.subscriptions.setMuted);
	// Shown at once, so ticking two topics quickly saves both.
	const setTopics = useMutation(api.subscriptions.setTopics).withOptimisticUpdate(
		(store, { publisherId, topics }) => {
			const shown = store.getQuery(api.subscriptions.overview, {});
			if (!shown) return;
			store.setQuery(
				api.subscriptions.overview,
				{},
				shown.map((row) =>
					row.publisher._id === publisherId ? { ...row, chosen: topics ?? undefined } : row
				)
			);
		}
	);
	const [topicsOpen, setTopicsOpen] = useState<Id<'publishers'> | null>(null);
	const settings = useQuery(api.notifications.settings);
	const browser = useBrowserPush();
	const [asking, setAsking] = useState<{
		publisherId: Id<'publishers'>;
		name: string;
		choice: NotifyChoice;
	} | null>(null);

	const save = (publisherId: Id<'publishers'>, choice: NotifyChoice) =>
		setMode({ publisherId, mode: choice, timeZone: timeZone() });

	/** Choosing the browser on a browser that isn't set up asks first, then the browser asks. */
	const choose = async (publisherId: Id<'publishers'>, name: string, choice: NotifyChoice) => {
		const wantsBrowser = choice === 'browser' || choice === 'both';
		if (wantsBrowser && !browser.subscribed) {
			if (browser.permission === 'granted') {
				const result = await browser.enable();
				if (result === 'on') {
					await save(publisherId, choice);
					return;
				}
			}
			return setAsking({ publisherId, name, choice });
		}
		await save(publisherId, choice);
	};

	if (rows?.length === 0) {
		return (
			<StateMessage words={noFollows}>
				<Button nativeButton={false} render={<Link href="/brands" />}>
					Browse brands
				</Button>
			</StateMessage>
		);
	}

	return (
		<div className="min-h-0 flex-1 overflow-y-auto">
			<div className="mx-auto max-w-3xl px-4 py-8">
				<h2 className="text-lg font-semibold">Publishers you follow</h2>
				<p className="mt-1 text-sm text-muted-foreground">
					Use the bell to hear when one publishes. Turning notifications off doesn’t unfollow.{' '}
					{rows?.some((row) => row.topics.length > 0)
						? 'Some let you choose topics. Changing topics doesn’t unfollow either, and starts with their next promotion. '
						: null}
					{unfollowNote}
				</p>
				{rows === undefined ? (
					<div className="mt-6 space-y-2" aria-busy="true">
						<output className="sr-only">Loading your subscriptions…</output>
						{[0, 1, 2].map((index) => (
							<Skeleton key={index} className="h-16 w-full" />
						))}
					</div>
				) : (
					<ul className="mt-6 divide-y rounded-lg border">
						{rows.map(({ publisher, following, lastReceivedAt, notify, muted, topics, chosen }) => {
							const choice: NotifyChoice = following ? (notify ?? 'off') : 'off';
							const topicsShown = topicsOpen === publisher._id && topics.length > 0;
							const panelId = `topics-${publisher._id}`;
							return (
								<li key={publisher._id} className="p-3">
									<div className="flex flex-wrap items-center gap-3">
										<PublisherAvatar name={publisher.name} className="size-10" />
										<div className="min-w-0 flex-1 text-sm">
											<p className="truncate font-medium">{publisher.name}</p>
											<p className="truncate text-muted-foreground">
												{[
													publisher.cadence,
													lastReceivedAt === undefined
														? 'no promotions yet'
														: `last promotion ${formatReceived(lastReceivedAt)}`,
													choice === 'off' ? null : notifyInfo[choice].label.toLowerCase(),
													following && muted ? 'muted: new promotions go to Archive' : null
												]
													.filter(Boolean)
													.join(' · ')}
											</p>
										</div>
										{following && muted ? (
											<Button
												variant="ghost"
												size="sm"
												onClick={() => void setMuted({ publisherId: publisher._id, muted: false })}
											>
												<Volume2Icon />
												Unmute<span className="sr-only"> {publisher.name}</span>
											</Button>
										) : null}
										{topics.length > 0 ? (
											// On phones, under the name.
											<div className="max-sm:order-last max-sm:basis-full max-sm:ps-13">
												<TopicsButton
													name={publisher.name}
													topics={topics}
													chosen={chosen}
													open={topicsShown}
													panelId={panelId}
													onToggle={() => setTopicsOpen(topicsShown ? null : publisher._id)}
												/>
											</div>
										) : null}
										{following ? (
											<NotifyMenu
												name={publisher.name}
												choice={choice}
												disabled={settings === undefined}
												onChoose={(next) => void choose(publisher._id, publisher.name, next)}
											/>
										) : null}
										<span className="text-sm text-muted-foreground max-sm:sr-only">
											{following ? 'Following' : 'Not following'}
										</span>
										<Switch
											checked={following}
											onCheckedChange={(checked) =>
												setConfirming({ publisher, action: checked ? 'follow' : 'unfollow' })
											}
											aria-label={`Follow ${publisher.name}`}
										/>
									</div>
									{topicsShown ? (
										<div id={panelId} className="mt-4 sm:ms-13">
											<TopicsPanel
												topics={topics}
												chosen={chosen}
												onSave={(next) => setTopics({ publisherId: publisher._id, topics: next })}
											/>
										</div>
									) : null}
								</li>
							);
						})}
					</ul>
				)}
			</div>
			<BeforeBrowserAsks
				publisherName={asking?.name ?? null}
				onClose={() => setAsking(null)}
				onAllow={async () => {
					if (asking === null) return null;
					const result = await browser.enable();
					if (result !== 'on') return browserProblem[result];
					await save(asking.publisherId, asking.choice);
					return null;
				}}
			/>
			<FollowDialog
				confirming={confirming}
				source="subscriptions"
				onClose={() => setConfirming(null)}
			/>
		</div>
	);
}
