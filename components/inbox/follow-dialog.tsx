'use client';

// Confirms a follow, spelling out what the subscriber agrees to, from the chosen design (04).
// Every follow in the app goes through it, so consent is always stated (PLAN.md, "Consent and
// privacy").
import { useMutation } from 'convex/react';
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
import { PublisherAvatar } from './publisher-avatar';

/** The consent a subscriber gives by following. Shown wherever a follow happens. */
export const followConsent = (name: string) =>
	`Following lets ${name} deliver promotions to your Email Mark inbox. Nothing is sent to your email address, and they never see who you are. We record when you followed.`;

export const unfollowNote =
	'Unfollowing stops new promotions straight away. Ones you already received stay until you archive or hide them, and you can follow again at any time.';

export type FollowablePublisher = Pick<Doc<'publishers'>, 'name' | 'category' | 'cadence'> & {
	_id: Id<'publishers'>;
};

export function FollowDialog({
	publisher,
	source,
	onClose
}: {
	/** The publisher to confirm, or null when the dialog is closed. */
	publisher: FollowablePublisher | null;
	source: 'publisher_page' | 'search' | 'onboarding';
	onClose: () => void;
}) {
	const follow = useMutation(api.subscriptions.follow);
	const [pending, setPending] = useState(false);

	async function confirm(publisherId: Id<'publishers'>) {
		setPending(true);
		try {
			await follow({ publisherId, source });
			onClose();
		} catch (error) {
			console.error('Could not follow', error);
		} finally {
			setPending(false);
		}
	}

	return (
		<Dialog open={publisher !== null} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="sm:max-w-md">
				{publisher ? (
					<>
						<DialogHeader>
							<DialogTitle>Follow {publisher.name}?</DialogTitle>
							<DialogDescription>{followConsent(publisher.name)}</DialogDescription>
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
						<p className="text-xs text-muted-foreground">{unfollowNote}</p>
						<DialogFooter>
							<Button variant="outline" onClick={onClose}>
								Cancel
							</Button>
							<Button disabled={pending} onClick={() => confirm(publisher._id)}>
								Follow
							</Button>
						</DialogFooter>
					</>
				) : null}
			</DialogContent>
		</Dialog>
	);
}
