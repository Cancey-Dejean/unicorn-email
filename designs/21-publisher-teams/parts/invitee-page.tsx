'use client';

// What the invited person sees when they open the invite link: who invited them, to which
// publisher, as what, and Join. Someone without an account signs up first and comes back here.
import { CheckIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { asRole, roleInfo, studioPublisher, type Role } from './team';

export function InviteePage({
	role = 'designer',
	from = 'Maya Lindqvist'
}: {
	role?: Role;
	from?: string;
}) {
	const [joined, setJoined] = useState(false);
	return (
		<main className="grid min-h-svh place-items-center bg-muted/40 p-4">
			<div className="grid w-full max-w-sm justify-items-center gap-4 rounded-xl border bg-background p-6 text-center shadow-sm">
				<PublisherAvatar publisher={studioPublisher} className="size-14" />
				{joined ? (
					<>
						<h1 className="text-lg font-semibold">You’re on the {studioPublisher.name} team</h1>
						<p className="text-sm text-muted-foreground">
							Their studio is now in your publisher switcher.
						</p>
						<Button>
							<CheckIcon />
							Open the studio
						</Button>
					</>
				) : (
					<>
						<h1 className="text-lg font-semibold">
							Join {studioPublisher.name} as {roleInfo[role].label.toLowerCase()}
						</h1>
						<p className="text-sm text-muted-foreground">
							{from} invited you. {asRole(role)}
						</p>
						<div className="grid w-full gap-2">
							<Button onClick={() => setJoined(true)}>Join the team</Button>
							<Button variant="ghost">Decline</Button>
						</div>
						<p className="text-xs text-muted-foreground">
							Signed in as june@lowlight.studio. The invite lasts 14 days.
						</p>
					</>
				)}
			</div>
		</main>
	);
}
