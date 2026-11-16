'use client';

// Confirms a follow or an unfollow, spelling out what the subscriber agrees to, from the chosen
// design (04). Every follow and unfollow in the app goes through it, so consent is always stated
// (PLAN.md, "Consent and privacy").
import { useMutation } from 'convex/react';
import type { FunctionArgs } from 'convex/server';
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
import { api } from '@/convex/_generated/api';
import type { Doc, Id } from '@/convex/_generated/dataModel';
import { rateLimitRefusal } from '@/lib/rate-limits';
import { PublisherAvatar } from './publisher-avatar';

/** The consent a subscriber gives by following. Shown wherever a follow happens. */
export const followConsent = (name: string) =>
	`Following lets ${name} deliver promotions to your Unicorn Email inbox. Nothing is sent to your email address unless you turn on the digest, and they never see who you are. We record when you followed.`;

export const unfollowNote =
	'Unfollowing stops new promotions straight away. Ones you already received stay until you archive or hide them, and you can follow again at any time.';

export type FollowablePublisher = Pick<Doc<'publishers'>, 'name' | 'category' | 'cadence'> & {
	_id: Id<'publishers'>;
};

export type Confirming = {
	publisher: FollowablePublisher;
	action: 'follow' | 'unfollow';
};

export function FollowDialog({
	confirming,
	source,
	onClose
}: {
	/** What to confirm, or null when the dialog is closed. */
	confirming: Confirming | null;
	/** Where a follow from here is recorded as coming from. */
	source: FunctionArgs<typeof api.subscriptions.follow>['source'];
	onClose: () => void;
}) {
	const follow = useMutation(api.subscriptions.follow);
	const unfollow = useMutation(api.subscriptions.unfollow);
	const [pending, setPending] = useState(false);
	const [refusal, setRefusal] = useState<string | null>(null);

	const close = () => {
		setRefusal(null);
		onClose();
	};

	async function confirm({ publisher, action }: Confirming) {
		setPending(true);
		setRefusal(null);
		try {
			if (action === 'follow') await follow({ publisherId: publisher._id, source });
			else await unfollow({ publisherId: publisher._id });
			onClose();
		} catch (error) {
			console.error(`Could not ${action}`, error);
			setRefusal(rateLimitRefusal(error));
		} finally {
			setPending(false);
		}
	}

	const publisher = confirming?.publisher;
	const following = confirming?.action === 'follow';
	return (
		<Dialog open={confirming !== null} onOpenChange={(open) => !open && close()}>
			<DialogContent className="sm:max-w-md">
				{confirming && publisher ? (
					<>
						<DialogHeader>
							<DialogTitle>
								{following ? 'Follow' : 'Unfollow'} {publisher.name}?
							</DialogTitle>
							<DialogDescription>
								{following ? followConsent(publisher.name) : unfollowNote}
							</DialogDescription>
						</DialogHeader>
						<div className="flex items-center gap-3 rounded-lg border p-3 text-sm">
							<PublisherAvatar name={publisher.name} className="size-10" />
							<div className="min-w-0">
								<p className="truncate font-medium">{publisher.name}</p>
								<p className="text-muted-foreground">
									{[publisher.category, publisher.cadence].filter(Boolean).join(' · ')}
								</p>
							</div>
						</div>
						{following ? <p className="text-xs text-muted-foreground">{unfollowNote}</p> : null}
						{refusal ? (
							<p role="alert" className="text-sm text-destructive">
								{refusal}
							</p>
						) : null}
						<DialogFooter>
							<Button variant="outline" onClick={close}>
								Cancel
							</Button>
							<Button
								variant={following ? 'default' : 'destructive'}
								disabled={pending}
								onClick={() => confirm(confirming)}
							>
								{following ? 'Follow' : 'Unfollow'}
							</Button>
						</DialogFooter>
					</>
				) : null}
			</DialogContent>
		</Dialog>
	);
}
