// How much of one limit is used, in words as well as in the bar's length and color.
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress';
import { usageState } from '@/convex/lib/plans';
import { formatCount } from '@/lib/studio';
import { cn } from '@/lib/utils';

const bar = {
	ok: '',
	near: '[&_[data-slot=progress-indicator]]:bg-amber-600 dark:[&_[data-slot=progress-indicator]]:bg-amber-500',
	full: '[&_[data-slot=progress-indicator]]:bg-destructive'
};
const words = {
	ok: 'text-muted-foreground',
	near: 'font-medium text-amber-700 dark:text-amber-400',
	full: 'font-medium text-destructive'
};

export function Meter({
	label,
	count,
	limit,
	children
}: {
	label: string;
	count: number;
	limit: number;
	/** What it counts, below the bar. */
	children: React.ReactNode;
}) {
	const state = usageState(count, limit);
	const left = limit - count;
	const of = `${formatCount(count)} of ${formatCount(limit)}`;
	return (
		<div className="grid content-start gap-2">
			<Progress
				value={Math.min(100, (count / limit) * 100)}
				className={cn('gap-2', bar[state])}
				getAriaValueText={() => of}
			>
				<ProgressLabel>{label}</ProgressLabel>
				<ProgressValue>{() => of}</ProgressValue>
			</Progress>
			<p className={cn('text-sm', words[state])}>
				{left < 0
					? `${formatCount(-left)} over`
					: left === 0
						? 'None left'
						: `${formatCount(left)} left`}
			</p>
			<p className="text-xs text-muted-foreground">{children}</p>
		</div>
	);
}
