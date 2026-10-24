import { StarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Delivery } from '@/designs/mock/data';
import { PublisherAvatar } from './publisher-avatar';

export function ResultRows({ deliveries }: { deliveries: Delivery[] }) {
	return (
		<ul className="divide-y">
			{deliveries.length === 0 ? (
				<li className="p-10 text-center text-sm text-muted-foreground">
					No promotions match. Try a different word or clear the filters.
				</li>
			) : null}
			{deliveries.map((delivery) => (
				<li key={delivery.id}>
					<button
						type="button"
						className="flex w-full items-center gap-3 px-4 py-2.5 text-start text-sm hover:bg-accent/60"
						aria-label={`${delivery.publisher}: ${delivery.title}${delivery.unread ? ', unread' : ''}`}
					>
						<PublisherAvatar publisher={delivery.promotion.publisher} className="size-7" />
						<span
							className={cn(
								'w-40 shrink-0 truncate max-md:hidden',
								delivery.unread && 'font-semibold'
							)}
						>
							{delivery.publisher}
						</span>
						<span className="min-w-0 flex-1 truncate">
							<span className={cn(delivery.unread && 'font-semibold')}>{delivery.title}</span>{' '}
							<span className="text-muted-foreground">— {delivery.preheader}</span>
						</span>
						{delivery.archived ? (
							<span className="shrink-0 text-xs text-muted-foreground">Archived</span>
						) : null}
						{delivery.favorite ? (
							<StarIcon
								className="size-3.5 shrink-0 fill-amber-500 text-amber-500"
								aria-label="Favorite"
							/>
						) : null}
						<span className="w-20 shrink-0 text-end text-xs text-muted-foreground">
							{delivery.date}
						</span>
					</button>
				</li>
			))}
		</ul>
	);
}
