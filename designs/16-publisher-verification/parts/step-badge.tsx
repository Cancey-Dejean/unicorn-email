// Where the request stands, as an icon and a word.
import {
	BadgeCheckIcon,
	CircleDashedIcon,
	CircleXIcon,
	HourglassIcon,
	LoaderCircleIcon,
	SearchXIcon,
	type LucideIcon
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { stepLabels, type Step } from './verification';

const look: Record<Step, { icon: LucideIcon; className: string; spin?: boolean }> = {
	start: { icon: CircleDashedIcon, className: 'text-muted-foreground' },
	added: { icon: CircleDashedIcon, className: 'text-muted-foreground' },
	checking: { icon: LoaderCircleIcon, className: 'text-muted-foreground', spin: true },
	missing: { icon: SearchXIcon, className: 'text-amber-700 dark:text-amber-400' },
	review: { icon: HourglassIcon, className: 'text-amber-700 dark:text-amber-400' },
	verified: { icon: BadgeCheckIcon, className: 'text-emerald-700 dark:text-emerald-400' },
	declined: { icon: CircleXIcon, className: 'text-destructive' }
};

export function StepBadge({ step, className }: { step: Step; className?: string }) {
	const { icon: Icon, className: tone, spin } = look[step];
	return (
		<Badge variant="outline" className={cn('gap-1', tone, className)}>
			<Icon className={cn(spin && 'motion-safe:animate-spin')} />
			{stepLabels[step]}
		</Badge>
	);
}
