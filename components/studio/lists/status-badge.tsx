// One treatment per publication status, from the chosen design (06): an icon and a word, never
// colour alone.
import {
	CalendarClockIcon,
	CircleAlertIcon,
	CircleCheckIcon,
	CirclePauseIcon,
	CircleXIcon,
	EyeOffIcon,
	HourglassIcon,
	FilePenIcon,
	FlaskConicalIcon,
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
	review: {
		label: 'In review',
		icon: HourglassIcon,
		className: 'text-amber-700 dark:text-amber-400'
	},
	rejected: { label: 'Not approved', icon: CircleXIcon, className: 'text-destructive' },
	scheduled: {
		label: 'Scheduled',
		icon: CalendarClockIcon,
		className: 'text-blue-700 dark:text-blue-400'
	},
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
	paused: {
		label: 'Paused',
		icon: CirclePauseIcon,
		className: 'text-amber-700 dark:text-amber-400'
	},
	failed: { label: 'Failed', icon: CircleAlertIcon, className: 'text-destructive' },
	removed: { label: 'Taken down', icon: EyeOffIcon, className: 'text-destructive' }
};

/** Going out, while two subjects are tried on part of the followers (issue 79). */
const testingInfo = { ...statusInfo.publishing, label: 'Testing', icon: FlaskConicalIcon };

export function StatusBadge({
	status,
	testing = false,
	className
}: {
	status: PublicationStatus;
	/** It is testing two subjects, which shows only while it is `publishing`. */
	testing?: boolean;
	className?: string;
}) {
	const info =
		testing && status === 'publishing'
			? { ...testingInfo, iconClassName: undefined }
			: statusInfo[status];
	return (
		<Badge variant="outline" className={cn('gap-1', info.className, className)}>
			<info.icon className={info.iconClassName} />
			{info.label}
		</Badge>
	);
}
