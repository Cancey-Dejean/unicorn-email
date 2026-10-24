'use client';

import {
	ArchiveIcon,
	ArchiveRestoreIcon,
	BadgeCheckIcon,
	ChevronsRightIcon,
	MailIcon,
	Maximize2Icon,
	StarIcon
} from 'lucide-react';
import Link from 'next/link';
import { PromotionFrame } from '@/components/promotion-frame';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { readerHref } from '@/designs/03-reader/parts/links';
import { frameTitle } from '@/designs/mock/data';
import type { Inbox } from './inbox-state';

export function Reader({
	inbox,
	closable = true,
	className
}: {
	inbox: Inbox;
	closable?: boolean;
	className?: string;
}) {
	const delivery = inbox.opened;
	return (
		<section aria-label="Reading pane" className={cn('flex h-full flex-col', className)}>
			{delivery ? (
				<>
					<div className="flex items-center gap-1 border-b px-3 py-2">
						{closable ? (
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label="Close reading pane"
								onClick={inbox.close}
							>
								<ChevronsRightIcon />
							</Button>
						) : null}
						<Button variant="ghost" size="sm" onClick={() => inbox.toggle(delivery.id, 'favorite')}>
							<StarIcon className={cn(delivery.favorite && 'fill-amber-500 text-amber-500')} />
							{delivery.favorite ? 'Favorited' : 'Favorite'}
						</Button>
						<Button variant="ghost" size="sm" onClick={() => inbox.toggle(delivery.id, 'archived')}>
							{delivery.archived ? (
								<>
									<ArchiveRestoreIcon /> Unarchive
								</>
							) : (
								<>
									<ArchiveIcon /> Archive
								</>
							)}
						</Button>
						<Button variant="ghost" size="sm" onClick={() => inbox.toggle(delivery.id, 'unread')}>
							<MailIcon /> Mark unread
						</Button>
						<Button
							size="sm"
							className="ms-auto"
							nativeButton={false}
							render={<Link href={readerHref(delivery.id, inbox.folder)} />}
						>
							<Maximize2Icon /> Expand
						</Button>
					</div>

					<header className="border-b px-5 py-4">
						<h2 className="text-lg font-semibold">{delivery.title}</h2>
						<div className="mt-2 flex items-center gap-2 text-sm">
							<Avatar className="size-6">
								<AvatarFallback
									className={cn(delivery.art, 'text-[10px] font-semibold text-stone-900')}
								>
									{delivery.initials}
								</AvatarFallback>
							</Avatar>
							<span className="font-medium">{delivery.publisher}</span>
							{delivery.promotion.publisher.verified ? (
								<Badge variant="outline" className="gap-1 text-emerald-700 dark:text-emerald-400">
									<BadgeCheckIcon className="size-3" /> Verified
								</Badge>
							) : null}
							<span className="ms-auto text-xs text-muted-foreground">{delivery.date}</span>
						</div>
					</header>

					<div className="min-h-0 flex-1 bg-muted p-4">
						<div className="h-full overflow-hidden rounded-lg border shadow-xs">
							<PromotionFrame
								key={delivery.promotion.slug}
								promotion={delivery.promotion}
								title={frameTitle(delivery.promotion)}
							/>
						</div>
					</div>
				</>
			) : (
				<div className="grid h-full place-items-center p-8 text-center text-sm text-muted-foreground">
					Select a promotion to read it here.
				</div>
			)}
		</section>
	);
}
