'use client';

// Confirms a follow or unfollow, spelling out what the subscriber is agreeing to.
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { PublisherAvatar } from './publisher-avatar';
import { followConsent, followerCount, unfollowNote, type Publishers } from './publishers-state';

export function ConfirmDialog({ publishers }: { publishers: Publishers }) {
	const pending = publishers.confirming;
	return (
		<Dialog
			open={pending !== null}
			onOpenChange={(open) => !open && publishers.setConfirming(null)}
		>
			<DialogContent className="sm:max-w-md">
				{pending ? (
					<>
						<DialogHeader>
							<DialogTitle>
								{pending.action === 'follow' ? 'Follow' : 'Unfollow'} {pending.publisher.name}?
							</DialogTitle>
							<DialogDescription>
								{pending.action === 'follow' ? followConsent(pending.publisher.name) : unfollowNote}
							</DialogDescription>
						</DialogHeader>
						<div className="flex items-center gap-3 rounded-lg border p-3 text-sm">
							<PublisherAvatar publisher={pending.publisher} className="size-10" />
							<div className="min-w-0">
								<PublisherAvatar publisher={pending.publisher} className="hidden" showName />
								<p className="text-muted-foreground">
									{pending.publisher.category} · {followerCount(pending.publisher)} ·{' '}
									{pending.publisher.cadence}
								</p>
							</div>
						</div>
						{pending.action === 'follow' ? (
							<p className="text-xs text-muted-foreground">{unfollowNote}</p>
						) : null}
						<DialogFooter>
							<Button variant="outline" onClick={() => publishers.setConfirming(null)}>
								Cancel
							</Button>
							<Button
								variant={pending.action === 'follow' ? 'default' : 'destructive'}
								onClick={() => publishers.confirm()}
							>
								{pending.action === 'follow' ? 'Follow' : 'Unfollow'}
							</Button>
						</DialogFooter>
					</>
				) : null}
			</DialogContent>
		</Dialog>
	);
}
