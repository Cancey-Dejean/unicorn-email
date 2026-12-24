/** Who gets what, as one bar: a part for each subject, then those who wait. */
import { cn } from '@/lib/utils';
import { letters, people } from './subjects';

export function SplitBar({
	each,
	count,
	rest,
	restLabel
}: {
	/** People on each subject. */
	each: number;
	/** How many subjects. */
	count: number;
	rest: number;
	restLabel: string;
}) {
	return (
		<ul className="flex gap-0.5 text-center text-xs" aria-label="Who gets what">
			{letters.slice(0, count).map((letter, index) => (
				<li
					key={letter}
					style={{ flexGrow: each }}
					className={cn(
						'min-w-14 basis-0 bg-primary/15 px-1 py-2',
						index === 0 && 'rounded-s-md',
						index === count - 1 && rest === 0 && 'rounded-e-md'
					)}
				>
					<span className="block font-semibold">{letter}</span>
					<span className="tabular-nums">{people(each)}</span>
				</li>
			))}
			{rest > 0 ? (
				<li style={{ flexGrow: rest }} className="min-w-20 basis-0 rounded-e-md bg-muted px-1 py-2">
					<span className="block font-semibold">{restLabel}</span>
					<span className="tabular-nums">{people(rest)}</span>
				</li>
			) : null}
		</ul>
	);
}
