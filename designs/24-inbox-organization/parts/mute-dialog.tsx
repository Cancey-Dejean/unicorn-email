'use client';

// Muting a publisher: you keep following, and new promotions skip the inbox for Archive. It's
// the inbox side of #71's digest-only: a muted publisher set to the digest is still listed there.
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

const names = (publishers: string[]) =>
	publishers.length === 1
		? publishers[0]
		: `${publishers.slice(0, -1).join(', ')} and ${publishers.at(-1)}`;

export function MuteDialog({
	publishers,
	onOpenChange,
	onMute
}: {
	/** Who to mute; empty means closed. */
	publishers: string[];
	onOpenChange: (open: boolean) => void;
	onMute: () => void;
}) {
	return (
		<Dialog open={publishers.length > 0} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Mute {publishers.length ? names(publishers) : ''}?</DialogTitle>
					<DialogDescription>
						New promotions go straight to Archive, unread, so your inbox stays quiet. You keep
						following, nothing already here moves, and the digest still lists them if it’s on for{' '}
						{publishers.length === 1 ? 'this publisher' : 'these publishers'}.
					</DialogDescription>
				</DialogHeader>
				<p className="text-sm text-muted-foreground">Unmute any time from Subscriptions.</p>
				<DialogFooter>
					<DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
					<Button
						onClick={() => {
							onMute();
							onOpenChange(false);
						}}
					>
						Mute
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
