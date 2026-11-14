'use client';

// The admin's side, the same in every option: a verification request is a fourth kind of item in
// the moderation queue (design 15), with what the check found beside the two decisions.
import { BadgeCheckIcon, CheckIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { domain, publisher } from './verification';

export function AdminReview() {
	const [decided, setDecided] = useState<'verified' | 'declined' | null>(null);
	return (
		<div className="mx-auto flex max-w-md flex-col gap-4 p-4 md:p-6">
			<p className="text-sm text-muted-foreground">
				<span className="font-medium text-foreground">1</span> of 3 to look at · Moderation
			</p>
			<Badge variant="outline" className="gap-1 self-start text-sky-700 dark:text-sky-400">
				<BadgeCheckIcon />
				Verification request
			</Badge>
			<div className="flex items-center gap-3">
				<PublisherAvatar publisher={publisher} className="size-9" />
				<div>
					<h2 className="font-semibold">{publisher.name}</h2>
					<p className="text-sm text-muted-foreground">Asked 20 min ago</p>
				</div>
			</div>
			<dl className="grid gap-3 text-sm">
				<div>
					<dt className="text-xs font-medium text-muted-foreground">Website</dt>
					<dd>{domain} · the one they applied with</dd>
				</div>
				<div>
					<dt className="text-xs font-medium text-muted-foreground">Proof</dt>
					<dd>The TXT record is on {domain}, checked 2 min ago</dd>
				</div>
				<div>
					<dt className="text-xs font-medium text-muted-foreground">Their history</dt>
					<dd>Approved Mar 4 · 14 promotions sent · no reports kept against them</dd>
				</div>
			</dl>
			{decided ? (
				<output className="rounded-md border p-3 text-sm">
					{decided === 'verified'
						? `${publisher.name} is verified. Their sends go out without review, and readers see the mark.`
						: `Declined. ${publisher.name} sees your reason and can ask again.`}
				</output>
			) : (
				<div className="flex flex-wrap gap-2">
					<Button onClick={() => setDecided('verified')}>
						<CheckIcon />
						Verify
					</Button>
					<Button variant="outline" onClick={() => setDecided('declined')}>
						<XIcon />
						Decline
					</Button>
				</div>
			)}
			<p className="text-xs text-muted-foreground">
				Verifying needs you to confirm it’s you again, as other privileged actions do.
			</p>
		</div>
	);
}
