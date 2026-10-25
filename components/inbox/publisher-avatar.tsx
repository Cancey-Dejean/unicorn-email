import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { initials } from '@/lib/inbox';
import { cn } from '@/lib/utils';

// The mock data's per-publisher artwork and verified mark have no backing data yet: publisher
// artwork arrives with publisher profiles (Phase 9) and verification with Phase 8. Until then
// every publisher gets the same neutral avatar with their initials.

/** A publisher's avatar, and with `showName` their name beside it. */
export function PublisherAvatar({
	name,
	className,
	showName = false
}: {
	name: string;
	className?: string;
	showName?: boolean;
}) {
	return (
		<span className="flex min-w-0 items-center gap-2">
			<Avatar className={cn('size-8', className)}>
				<AvatarFallback className="text-[0.7em] font-semibold">{initials(name)}</AvatarFallback>
			</Avatar>
			{showName ? <span className="truncate font-medium">{name}</span> : null}
		</span>
	);
}
