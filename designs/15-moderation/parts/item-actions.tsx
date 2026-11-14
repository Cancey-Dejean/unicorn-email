'use client';

// The two decisions on a queue item, plus Verify on a held send's publisher, which lets their
// later sends go out without review.
import { BadgeCheckIcon, CheckIcon, XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { kindInfo, type QueueItem, type QueueState } from './queue';

export function ItemActions({
	queue,
	item,
	size = 'sm',
	withVerify = false,
	className
}: {
	queue: QueueState;
	item: QueueItem;
	size?: 'sm' | 'default';
	withVerify?: boolean;
	className?: string;
}) {
	const info = kindInfo[item.kind];
	return (
		<div className={cn('flex flex-wrap items-center gap-2', className)}>
			<Button size={size} onClick={() => queue.approve(item)}>
				<CheckIcon />
				{info.approve}
			</Button>
			<Button size={size} variant="outline" onClick={() => queue.askToReject(item)}>
				<XIcon />
				{info.reject}
			</Button>
			{withVerify && item.kind === 'held' && !item.verified ? (
				<Button
					size={size}
					variant="ghost"
					onClick={() => queue.verify(item.promotion.publisher.slug)}
				>
					<BadgeCheckIcon />
					Verify {item.promotion.publisher.name}
				</Button>
			) : null}
		</div>
	);
}

/** "5,100 followers · As soon as it’s approved", for a held send. */
export const sendLine = (item: QueueItem) =>
	item.send ? `${item.send.audience.toLocaleString('en-US')} followers · ${item.send.at}` : null;
