// One treatment per publication status, from the chosen design (06): an icon and a word, never
// colour alone. Scheduling and pausing add scheduled and paused (issue 51).
import {
	CircleAlertIcon,
	CircleCheckIcon,
	FilePenIcon,
	LoaderCircleIcon,
	type LucideIcon
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { PublicationStatus } from '@/lib/studio';
import { cn } from '@/lib/utils';

export const statusInfo: Record<
	PublicationStatus,
	{ label: string; icon: LucideIcon; className: string; iconClassName?: string }
> = {
	draft: { label: 'Draft', icon: FilePenIcon, className: 'text-muted-foreground' },
	publishing: {
		label: 'Publishing',
		icon: LoaderCircleIcon,
		className: 'text-blue-700 dark:text-blue-400',
		iconClassName: 'motion-safe:animate-spin'
	},
	published: {
		label: 'Published',
		icon: CircleCheckIcon,
		className: 'text-emerald-700 dark:text-emerald-400'
	},
	failed: { label: 'Failed', icon: CircleAlertIcon, className: 'text-destructive' }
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
			<info.icon className={info.iconClassName} />
			{info.label}
		</Badge>
	);
}
