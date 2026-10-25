// One treatment per publication status, from the chosen design (06): an icon and a word, never
// colour alone. Phase 5 adds scheduled, publishing, paused and failed.
import { CircleCheckIcon, FilePenIcon, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { PublicationStatus } from '@/lib/studio';
import { cn } from '@/lib/utils';

export const statusInfo: Record<
	PublicationStatus,
	{ label: string; icon: LucideIcon; className: string }
> = {
	draft: { label: 'Draft', icon: FilePenIcon, className: 'text-muted-foreground' },
	published: {
		label: 'Published',
		icon: CircleCheckIcon,
		className: 'text-emerald-700 dark:text-emerald-400'
	}
};

export function StatusBadge({
	status,
	className
}: {
	status: PublicationStatus;
	className?: string;
}) {
	const info = statusInfo[status];
	return (
		<Badge variant="outline" className={cn('gap-1', info.className, className)}>
			<info.icon />
			{info.label}
		</Badge>
	);
}
