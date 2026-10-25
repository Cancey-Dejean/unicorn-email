'use client';

// Subscriptions from the chosen design (04, filter chips, toggle list, card grid): the publishers
// the subscriber follows, and those they unfollowed whose promotions are still in the inbox, as
// rows with an on / off switch. Both directions go through the consent dialog.
import { useQuery } from 'convex/react';
import { UsersIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { FollowDialog, unfollowNote, type Confirming } from '@/components/inbox/follow-dialog';
import { PublisherAvatar } from '@/components/inbox/publisher-avatar';
import { StateMessage } from '@/components/inbox/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { api } from '@/convex/_generated/api';
import { formatReceived } from '@/lib/inbox';

const noFollows = {
	icon: UsersIcon,
	title: 'You don’t follow any publishers yet',
	description: 'Follow publishers in Discover and their promotions arrive in your inbox.'
};

export function SubscriptionsList() {
	const rows = useQuery(api.subscriptions.overview);
	const [confirming, setConfirming] = useState<Confirming | null>(null);

	if (rows?.length === 0) {
		return (
			<StateMessage words={noFollows}>
				<Button nativeButton={false} render={<Link href="/discover" />}>
					Discover publishers
				</Button>
			</StateMessage>
		);
	}

	return (
		<div className="min-h-0 flex-1 overflow-y-auto">
			<div className="mx-auto max-w-3xl px-4 py-8">
				<h2 className="text-lg font-semibold">Publishers you follow</h2>
				<p className="mt-1 text-sm text-muted-foreground">{unfollowNote}</p>
				{rows === undefined ? (
					<div className="mt-6 space-y-2" aria-busy="true">
						<output className="sr-only">Loading your subscriptions…</output>
						{[0, 1, 2].map((index) => (
							<Skeleton key={index} className="h-16 w-full" />
						))}
					</div>
				) : (
					<ul className="mt-6 divide-y rounded-lg border">
						{rows.map(({ publisher, following, lastReceivedAt }) => (
							<li key={publisher._id} className="flex items-center gap-3 p-3">
								<PublisherAvatar name={publisher.name} className="size-10" />
								<div className="min-w-0 flex-1 text-sm">
									<p className="truncate font-medium">{publisher.name}</p>
									<p className="truncate text-muted-foreground">
										{[
											publisher.cadence,
											lastReceivedAt === undefined
												? 'no promotions yet'
												: `last promotion ${formatReceived(lastReceivedAt)}`
										]
											.filter(Boolean)
											.join(' · ')}
									</p>
								</div>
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
							</li>
						))}
					</ul>
				)}
			</div>
			<FollowDialog
				confirming={confirming}
				source="subscriptions"
				onClose={() => setConfirming(null)}
			/>
		</div>
	);
}
