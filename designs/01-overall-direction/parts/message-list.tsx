import { StarIcon } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { deliveryGroups } from '@/designs/mock/data';
import { InboxFilters } from './inbox-filters';

export function MessageList({
	selectedId = 1,
	showHeader = true
}: {
	selectedId?: number;
	showHeader?: boolean;
}) {
	return (
		<div className="flex h-full flex-col">
			{showHeader ? (
				<header className="flex items-center gap-2 border-b px-4 py-2.5">
					<h1 className="text-base font-semibold">Inbox</h1>
					<div className="ms-auto flex items-center gap-1.5">
						<InboxFilters />
					</div>
				</header>
			) : null}

			<ScrollArea className="min-h-0 flex-1">
				{deliveryGroups.map((group) => (
					<section key={group.label}>
						<h2 className="px-4 pt-5 pb-1.5 text-xs font-medium text-muted-foreground">
							{group.label}
						</h2>
						<ul>
							{group.items.map((delivery) => (
								<li key={delivery.id}>
									<button
										type="button"
										aria-current={delivery.id === selectedId ? 'true' : undefined}
										className={cn(
											'flex w-full items-center gap-3 px-4 py-2 text-start text-sm hover:bg-accent/60',
											delivery.id === selectedId && 'bg-accent'
										)}
									>
										<span
											className={cn(
												'size-1.5 shrink-0 rounded-full',
												delivery.unread && 'bg-blue-600'
											)}
										/>
										{delivery.unread ? <span className="sr-only">Unread.</span> : null}
										<span
											className={cn(
												'w-36 shrink-0 truncate',
												delivery.unread ? 'font-semibold' : 'text-muted-foreground'
											)}
										>
											{delivery.publisher}
										</span>
										<span className="min-w-0 flex-1 truncate">
											<span className={cn(delivery.unread && 'font-semibold')}>
												{delivery.title}
											</span>{' '}
											<span className="text-muted-foreground">{delivery.preheader}</span>
										</span>
										{delivery.favorite ? (
											<>
												<StarIcon className="size-3.5 shrink-0 fill-amber-500 text-amber-500" />
												<span className="sr-only">Favorite.</span>
											</>
										) : null}
										<span className="w-16 shrink-0 text-end text-xs text-muted-foreground">
											{delivery.date}
										</span>
									</button>
								</li>
							))}
						</ul>
					</section>
				))}
			</ScrollArea>
		</div>
	);
}
