import { BadgeCheckIcon } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { Publisher } from '@/designs/mock/data';

/** The publisher's avatar, and with `showName` their name and verified mark beside it. */
export function PublisherAvatar({
	publisher,
	className,
	showName = false
}: {
	publisher: Publisher;
	className?: string;
	showName?: boolean;
}) {
	return (
		<span className="flex min-w-0 items-center gap-2">
			<Avatar className={cn('size-8', className)}>
				<AvatarFallback className={cn(publisher.art, 'text-[0.7em] font-semibold text-stone-900')}>
					{publisher.initials}
				</AvatarFallback>
			</Avatar>
			{showName ? (
				<>
					<span className="truncate font-medium">{publisher.name}</span>
					{publisher.verified ? (
						<BadgeCheckIcon
							className="size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
							aria-label="Verified"
						/>
					) : null}
				</>
			) : null}
		</span>
	);
}
