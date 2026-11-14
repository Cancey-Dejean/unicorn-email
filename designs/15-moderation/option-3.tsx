'use client';

// 15 Moderation · Option 3: One at a time
//
// The queue is worked through like a review: the promotion fills the page as subscribers will
// see it, and a panel beside it says why it's here and holds the decisions. Deciding moves on to
// the next item; Skip leaves it for later. On phones the panel sits above the promotion.
//
// Mobbin references (researched through the Mobbin MCP):
// - Wix — https://mobbin.com/screens/2304336e-a523-460e-9f8a-2d5ed586144b
//   Taken: review the content itself, with when it would go out, then Approve or Dismiss beside it.
// - Whop — https://mobbin.com/screens/88f31e08-8b43-4cf7-b26f-6d73d6a73dc1
//   Taken: one request at a time with two equal, plainly worded decisions.
// - Buffer — https://mobbin.com/screens/e1a5b7cb-1f3b-4c3b-8930-feee1c348ec5
//   Taken: a review step that says up front how many items are fine and how many need a look.
import { ChevronLeftIcon, ChevronRightIcon, UndoIcon } from 'lucide-react';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import { frameTitle } from '@/designs/mock/data';
import { AdminShell } from '@/designs/09-admin/parts/admin-shell';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { EmptyQueue } from './parts/empty-queue';
import { ItemActions, sendLine } from './parts/item-actions';
import { KindBadge } from './parts/kind-badge';
import { outcomes, useQueue } from './parts/queue';
import { RejectDialog } from './parts/reject-dialog';

export default function OneAtATime() {
	const queue = useQueue();
	const [position, setPosition] = useState(0);
	const total = queue.open.length;
	// Deciding removes the item, so the same position shows the next one.
	const index = Math.min(position, Math.max(total - 1, 0));
	const item = queue.open[index];

	return (
		<AdminShell
			title="Moderation"
			actions={
				queue.decided.length > 0 ? (
					<Button variant="outline" size="sm" onClick={queue.undo}>
						<UndoIcon />
						Undo last
					</Button>
				) : null
			}
		>
			{!item ? (
				<div className="p-6">
					<EmptyQueue />
				</div>
			) : (
				<div className="flex h-full flex-col md:flex-row">
					<aside
						aria-label="Review"
						className="flex shrink-0 flex-col gap-4 border-b p-4 md:w-80 md:overflow-y-auto md:border-e md:border-b-0 md:p-6"
					>
						<div className="flex items-center justify-between text-sm text-muted-foreground">
							<span>
								<span className="font-medium text-foreground tabular-nums">{index + 1}</span> of{' '}
								<span className="tabular-nums">{total}</span> to look at
							</span>
							<div className="flex gap-1">
								<Button
									size="icon-sm"
									variant="ghost"
									aria-label="Previous"
									disabled={index === 0}
									onClick={() => setPosition(index - 1)}
								>
									<ChevronLeftIcon />
								</Button>
								<Button
									size="icon-sm"
									variant="ghost"
									aria-label="Skip to the next"
									disabled={index === total - 1}
									onClick={() => setPosition(index + 1)}
								>
									<ChevronRightIcon />
								</Button>
							</div>
						</div>
						<KindBadge kind={item.kind} className="self-start" />
						<div className="flex items-center gap-3">
							<PublisherAvatar publisher={item.promotion.publisher} className="size-9" />
							<div className="min-w-0">
								<h2 className="leading-snug font-semibold">{item.promotion.title}</h2>
								<p className="text-sm text-muted-foreground">
									{item.promotion.publisher.name} · {item.when}
								</p>
							</div>
						</div>
						<dl className="grid gap-3 text-sm">
							<div>
								<dt className="text-xs font-medium text-muted-foreground">Why it’s here</dt>
								{item.why.map((line) => (
									<dd key={line}>{line}</dd>
								))}
							</div>
							{sendLine(item) ? (
								<div>
									<dt className="text-xs font-medium text-muted-foreground">If you approve</dt>
									<dd>{sendLine(item)}</dd>
								</div>
							) : null}
						</dl>
						<ItemActions
							queue={queue}
							item={item}
							size="default"
							withVerify
							className="md:flex-col md:items-stretch"
						/>
						<p className="text-xs text-muted-foreground">{outcomes[item.kind].approve}</p>
					</aside>
					<section aria-label="Promotion" className="min-h-96 flex-1 bg-muted p-4">
						<div className="h-full overflow-hidden rounded-lg border shadow-xs">
							<PromotionFrame
								key={item.id}
								promotion={item.promotion}
								title={frameTitle(item.promotion)}
							/>
						</div>
					</section>
				</div>
			)}
			<RejectDialog queue={queue} />
		</AdminShell>
	);
}
