'use client';

// 15 Moderation · Option 2: A feed of cards
//
// One column of cards, oldest first, filtered by chips. Each card says why it's here in a line
// of its own and ends in its decisions, so most items are settled without leaving the feed.
// "Show promotion" opens it in the card itself, as subscribers will see it.
//
// Mobbin references (researched through the Mobbin MCP):
// - Reddit — https://mobbin.com/screens/c20fd251-fbfe-471b-b3a4-c0175cf1ada4
//   Taken: the mod queue as cards, each with its flag beside the title and Approve and Remove
//   in a row beneath.
// - X — https://mobbin.com/screens/fc37ca5f-ac9f-4bf8-9065-76437e630847
//   Taken: the post itself shown inside the card, with the rule it broke on a line under it.
// - 7shifts — https://mobbin.com/screens/cc7d3fa8-66ee-45cb-9332-e7e557975c70
//   Taken: pending requests as a short list where each line ends in Approve and Decline.
import { ChevronDownIcon } from 'lucide-react';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { frameTitle } from '@/designs/mock/data';
import { AdminShell } from '@/designs/09-admin/parts/admin-shell';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { cn } from '@/lib/utils';
import { EmptyQueue } from './parts/empty-queue';
import { ItemActions, sendLine } from './parts/item-actions';
import { KindBadge } from './parts/kind-badge';
import { kindInfo, useQueue, type QueueKind } from './parts/queue';
import { RejectDialog } from './parts/reject-dialog';

const kinds: QueueKind[] = ['held', 'reported', 'flagged'];

export default function FeedOfCards() {
	const queue = useQueue();
	const [shown, setShown] = useState<QueueKind[]>(kinds);
	const [expanded, setExpanded] = useState<string | null>(null);
	const items = queue.open.filter((item) => shown.includes(item.kind));

	return (
		<AdminShell title="Moderation">
			<div className="mx-auto flex max-w-2xl flex-col gap-4 p-4 md:p-6">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<p className="text-sm text-muted-foreground">{queue.count()} to look at, oldest first</p>
					<ToggleGroup
						multiple
						variant="outline"
						size="sm"
						value={shown}
						onValueChange={(value) => setShown(value as QueueKind[])}
						aria-label="Show"
					>
						{kinds.map((kind) => (
							<ToggleGroupItem key={kind} value={kind}>
								{kindInfo[kind].plural}
								<span className="text-muted-foreground tabular-nums">{queue.count(kind)}</span>
							</ToggleGroupItem>
						))}
					</ToggleGroup>
				</div>
				{items.length === 0 ? (
					<EmptyQueue />
				) : (
					<ul className="flex flex-col gap-3">
						{items.map((item) => {
							const open = expanded === item.id;
							return (
								<li key={item.id}>
									<Card className="gap-3 py-4">
										<CardHeader className="px-4">
											<div className="flex items-center gap-3">
												<PublisherAvatar publisher={item.promotion.publisher} className="size-8" />
												<div className="min-w-0 flex-1">
													<CardTitle className="truncate text-base">
														{item.promotion.title}
													</CardTitle>
													<p className="text-xs text-muted-foreground">
														{item.promotion.publisher.name} · {item.when}
													</p>
												</div>
												<KindBadge kind={item.kind} className="max-sm:hidden" />
											</div>
										</CardHeader>
										<CardContent className="flex flex-col gap-2 px-4 text-sm">
											<KindBadge kind={item.kind} className="sm:hidden" />
											<ul className="rounded-md bg-muted px-3 py-2 text-muted-foreground">
												{item.why.map((line) => (
													<li key={line}>{line}</li>
												))}
												{sendLine(item) ? <li>{sendLine(item)}</li> : null}
											</ul>
											<Button
												variant="ghost"
												size="sm"
												className="self-start"
												aria-expanded={open}
												onClick={() => setExpanded(open ? null : item.id)}
											>
												<ChevronDownIcon
													className={cn('transition-transform', open && 'rotate-180')}
												/>
												{open ? 'Hide promotion' : 'Show promotion'}
											</Button>
											{open ? (
												<div className="h-96 overflow-hidden rounded-md border">
													<PromotionFrame
														promotion={item.promotion}
														title={frameTitle(item.promotion)}
													/>
												</div>
											) : null}
										</CardContent>
										<CardFooter className="border-t px-4 pt-3">
											<ItemActions queue={queue} item={item} withVerify />
										</CardFooter>
									</Card>
								</li>
							);
						})}
					</ul>
				)}
			</div>
			<RejectDialog queue={queue} />
		</AdminShell>
	);
}
