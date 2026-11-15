// The appeal's state as an icon and a word.
import {
	CircleCheckIcon,
	CircleDashedIcon,
	HourglassIcon,
	ScaleIcon,
	type LucideIcon
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { appealLabels, type AppealStatus } from './appeals';

const look: Record<AppealStatus, { icon: LucideIcon; className: string }> = {
	none: { icon: CircleDashedIcon, className: 'text-muted-foreground' },
	waiting: { icon: HourglassIcon, className: 'text-amber-700 dark:text-amber-400' },
	upheld: { icon: ScaleIcon, className: 'text-muted-foreground' },
	reversed: { icon: CircleCheckIcon, className: 'text-emerald-700 dark:text-emerald-400' }
};

export function AppealBadge({ status, className }: { status: AppealStatus; className?: string }) {
	const { icon: Icon, className: tone } = look[status];
	return (
		<Badge variant="outline" className={cn('gap-1', tone, className)}>
			<Icon />
			{appealLabels[status]}
		</Badge>
	);
}
