// How much of one limit is used, in words as well as in the bar's length and color.
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { formatCount, stateOf } from './usage';

const bar = {
	ok: '',
	near: '[&_[data-slot=progress-indicator]]:bg-amber-600 dark:[&_[data-slot=progress-indicator]]:bg-amber-500',
	full: '[&_[data-slot=progress-indicator]]:bg-destructive'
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
	children?: React.ReactNode;
}) {
	const state = stateOf(count, limit);
	const left = limit - count;
	return (
		<div className="grid content-start gap-2">
			<Progress
				value={Math.min(100, (count / limit) * 100)}
				className={cn('gap-2', bar[state])}
				getAriaValueText={() => `${formatCount(count)} of ${formatCount(limit)}`}
			>
				<ProgressLabel>{label}</ProgressLabel>
				<ProgressValue>{() => `${formatCount(count)} of ${formatCount(limit)}`}</ProgressValue>
			</Progress>
			<p
				className={cn(
					'text-sm font-medium',
					state === 'ok' && 'font-normal text-muted-foreground',
					state === 'near' && 'text-amber-700 dark:text-amber-400',
					state === 'full' && 'text-destructive'
				)}
			>
				{left < 0
					? `${formatCount(-left)} over`
					: left === 0
						? 'None left'
						: `${formatCount(left)} left`}
			</p>
			{children ? <p className="text-xs text-muted-foreground">{children}</p> : null}
		</div>
	);
}
