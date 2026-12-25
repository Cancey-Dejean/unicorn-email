'use client';

// Muting a publisher (issue 72): you keep following, and new promotions skip the inbox for
// Archive. It asks first, as it changes where future promotions go.
import { useMutation } from 'convex/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';

export type Muting = { _id: Id<'publishers'>; name: string };

const names = (publishers: Muting[]) => {
	const all = publishers.map((p) => p.name);
	return all.length === 1 ? all[0] : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`;
};

export function MuteDialog({
	publishers,
	onOpenChange
}: {
	/** Who to mute; empty means closed. */
	publishers: Muting[];
	onOpenChange: (open: boolean) => void;
}) {
	const setMuted = useMutation(api.subscriptions.setMuted);
	const [failed, setFailed] = useState(false);
	const one = publishers.length === 1;
	return (
		<Dialog
			open={publishers.length > 0}
			onOpenChange={(open) => {
				onOpenChange(open);
				setFailed(false);
			}}
		>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Mute {publishers.length ? names(publishers) : ''}?</DialogTitle>
					<DialogDescription>
						New promotions go straight to Archive, unread, with no email or browser notification as
						they arrive. You keep following, nothing already here moves, and a daily or weekly
						digest still lists them if it’s on for {one ? 'this publisher' : 'these publishers'}.
					</DialogDescription>
				</DialogHeader>
				<p className="text-sm text-muted-foreground">Unmute any time from Subscriptions.</p>
				{failed ? (
					<p role="alert" className="text-sm text-destructive">
						That didn’t work. Try again.
					</p>
				) : null}
				<DialogFooter>
					<DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
					<Button
						onClick={async () => {
							try {
								for (const p of publishers) await setMuted({ publisherId: p._id, muted: true });
								onOpenChange(false);
							} catch (error) {
								console.error('Could not mute', error);
								setFailed(true);
							}
						}}
					>
						Mute
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
