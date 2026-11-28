'use client';

// The inbox list, aware of what is on this device. Offline, a promotion that isn't kept here
// can't open: its row says so, or the list leaves it out. A change waiting to sync says so too.
import { BadgeCheckIcon, CloudUploadIcon, HardDriveIcon, StarIcon } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import type { Delivery } from '@/designs/mock/data';
import { cn } from '@/lib/utils';
import type { OfflineInbox } from './offline-state';

export function OfflineTable({
	state,
	rows,
	empty = 'Nothing here.',
	/** Mark the promotions kept on this device, online too. */
	markSaved = false,
	/** Offline, leave out what isn't on this device instead of listing it greyed. */
	hideUnsaved = false,
	footer
}: {
	state: OfflineInbox;
	rows: Delivery[];
	empty?: React.ReactNode;
	markSaved?: boolean;
	hideUnsaved?: boolean;
	footer?: React.ReactNode;
}) {
	const shown = !state.online && hideUnsaved ? rows.filter((d) => state.isSaved(d.id)) : rows;
	return (
		<ScrollArea className="min-h-0 flex-1">
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead className="hidden w-56 ps-4 md:table-cell">Publisher</TableHead>
						<TableHead className="ps-4 md:ps-2">Promotion</TableHead>
						<TableHead className="w-10">
							<span className="sr-only">Favorite</span>
						</TableHead>
						<TableHead className="hidden w-28 pe-4 text-end md:table-cell">Received</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{shown.length === 0 ? (
						<TableRow>
							<TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
								{empty}
							</TableCell>
						</TableRow>
					) : null}
					{shown.map((delivery) => {
						const kept = state.isSaved(delivery.id);
						const away = !state.online && !kept;
						const waiting = state.waiting.some((w) => w.id === delivery.id);
						return (
							<TableRow
								key={delivery.id}
								className={cn('focus-within:bg-muted/60', away && 'hover:bg-transparent')}
							>
								<TableCell className="hidden ps-4 md:table-cell">
									<span className={cn('flex items-center gap-2', away && 'opacity-60')}>
										<Avatar className="size-6">
											<AvatarFallback
												className={cn(delivery.art, 'text-[10px] font-semibold text-stone-900')}
											>
												{delivery.initials}
											</AvatarFallback>
										</Avatar>
										<span className={cn('truncate', delivery.unread && 'font-semibold')}>
											{delivery.publisher}
										</span>
										{delivery.promotion.publisher.verified ? (
											<BadgeCheckIcon
												className="size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
												aria-label="Verified"
											/>
										) : null}
									</span>
								</TableCell>
								<TableCell className="max-w-0 ps-4 md:ps-2">
									<button
										type="button"
										aria-disabled={away || undefined}
										className={cn(
											'flex w-full items-center gap-2 rounded-sm text-start outline-none focus-visible:ring-2 focus-visible:ring-ring',
											away && 'cursor-not-allowed'
										)}
										onClick={() => state.open(delivery.id)}
									>
										{delivery.unread ? (
											<>
												<span className="size-1.5 shrink-0 rounded-full bg-blue-600" />
												<span className="sr-only">Unread.</span>
											</>
										) : null}
										<span className={cn('min-w-0 flex-1 truncate', away && 'opacity-60')}>
											<span className="me-1 text-xs text-muted-foreground md:hidden">
												{delivery.publisher} ·
											</span>
											<span className={cn(delivery.unread && 'font-semibold')}>
												{delivery.title}
											</span>
											<span className="hidden text-muted-foreground lg:inline">
												{' '}
												— {delivery.preheader}
											</span>
										</span>
										{waiting ? (
											<span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
												<CloudUploadIcon className="size-3.5" aria-hidden="true" />
												Waiting to sync
											</span>
										) : away ? (
											<span className="shrink-0 text-xs text-muted-foreground">
												Not on this device
											</span>
										) : kept && (markSaved || !state.online) ? (
											<HardDriveIcon
												className="size-3.5 shrink-0 text-muted-foreground"
												aria-label="On this device"
											/>
										) : null}
									</button>
								</TableCell>
								<TableCell>
									<Button
										variant="ghost"
										size="icon-sm"
										disabled={away}
										aria-label={delivery.favorite ? 'Remove from favorites' : 'Add to favorites'}
										aria-pressed={delivery.favorite}
										onClick={() => state.toggle(delivery.id, 'favorite')}
									>
										<StarIcon
											className={cn(
												delivery.favorite
													? 'fill-amber-500 text-amber-500'
													: 'text-muted-foreground/50'
											)}
										/>
									</Button>
								</TableCell>
								<TableCell className="hidden pe-4 text-end text-muted-foreground md:table-cell">
									{delivery.date}
								</TableCell>
							</TableRow>
						);
					})}
				</TableBody>
			</Table>
			{footer}
		</ScrollArea>
	);
}
