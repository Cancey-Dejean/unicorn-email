'use client';

// The empty inbox from the chosen states design (05): the message, then up to four publishers
// to follow, each through the consent dialog. A followed publisher leaves the list. Only someone
// who follows nobody is told to follow a few.
import { useQuery } from 'convex/react';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { api } from '@/convex/_generated/api';
import { FollowDialog, type Confirming } from './follow-dialog';
import { PublisherAvatar } from './publisher-avatar';
import { caughtUpInbox, emptyInbox, StateMessage } from './states';

export function EmptyInbox() {
	const following = useQuery(api.subscriptions.following);
	const suggestions = useQuery(api.subscriptions.suggested, { limit: 4 });
	const [confirming, setConfirming] = useState<Confirming | null>(null);

	return (
		<>
			<StateMessage
				words={following?.length ? caughtUpInbox : emptyInbox}
				className="mx-auto h-auto max-w-xl"
				contentClassName="max-w-none"
			>
				{suggestions?.length ? (
					<div className="w-full text-start">
						<h3 className="text-sm font-medium">Suggested for you</h3>
						<ul className="mt-2 divide-y rounded-lg border">
							{suggestions.map((publisher) => (
								<li key={publisher._id} className="flex items-center gap-3 p-3 text-sm">
									<PublisherAvatar name={publisher.name} className="size-9" />
									<div className="min-w-0 flex-1">
										<p className="truncate font-medium">{publisher.name}</p>
										<p className="truncate text-muted-foreground">
											{[publisher.category, publisher.cadence].filter(Boolean).join(' · ')}
										</p>
									</div>
									<Button
										variant="outline"
										size="sm"
										aria-label={`Follow ${publisher.name}`}
										onClick={() => setConfirming({ publisher, action: 'follow' })}
									>
										Follow
									</Button>
								</li>
							))}
						</ul>
					</div>
				) : null}
				<Button variant="link" nativeButton={false} render={<Link href="/brands" />}>
					See all brands
				</Button>
			</StateMessage>
			<FollowDialog
				confirming={confirming}
				source="onboarding"
				onClose={() => setConfirming(null)}
			/>
		</>
	);
}
