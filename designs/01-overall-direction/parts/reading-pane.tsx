import {
	ArchiveIcon,
	ArrowDownIcon,
	ArrowUpIcon,
	BadgeCheckIcon,
	ChevronsRightIcon,
	Maximize2Icon,
	StarIcon
} from 'lucide-react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { deliveries, frameTitle } from '@/designs/mock/data';

export function ReadingPane() {
	const delivery = deliveries[0];
	return (
		<section aria-label="Reading pane" className="flex h-full flex-col">
			<div className="flex items-center justify-between border-b px-3 py-2">
				<div className="flex">
					<Button variant="ghost" size="icon-sm" aria-label="Close reading pane">
						<ChevronsRightIcon />
					</Button>
					<Button variant="ghost" size="icon-sm" aria-label="Previous message">
						<ArrowUpIcon />
					</Button>
					<Button variant="ghost" size="icon-sm" aria-label="Next message">
						<ArrowDownIcon />
					</Button>
				</div>
				<div className="flex items-center gap-1">
					<Button variant="ghost" size="sm">
						<StarIcon /> Favorite
					</Button>
					<Button variant="ghost" size="sm">
						<ArchiveIcon /> Archive
					</Button>
					<Button size="sm">
						<Maximize2Icon /> Expand
					</Button>
				</div>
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
					<Badge variant="outline" className="gap-1 text-emerald-700 dark:text-emerald-400">
						<BadgeCheckIcon className="size-3" /> Verified
					</Badge>
					<span className="ms-auto text-xs text-muted-foreground">Today, {delivery.date}</span>
				</div>
			</header>

			<div className="min-h-0 flex-1 bg-muted p-4">
				<div className="h-full overflow-hidden rounded-lg border shadow-xs">
					<PromotionFrame promotion={delivery.promotion} title={frameTitle(delivery.promotion)} />
				</div>
			</div>
		</section>
	);
}
