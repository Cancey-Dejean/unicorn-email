'use client';

// One of a few either-or choices, as the Publish panel's Now / Later and visibility cards.
import { cn } from '@/lib/utils';

export function ChoiceCard({
	name,
	checked,
	onChoose,
	title,
	hint,
	end
}: {
	/** The radio group's name. */
	name: string;
	checked: boolean;
	onChoose: () => void;
	title: string;
	hint: string;
	/** A count at the end of the title's line. */
	end?: string;
}) {
	return (
		<label
			className={cn(
				'cursor-pointer rounded-lg border p-3 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring',
				checked && 'border-primary bg-accent/50'
			)}
		>
			<input type="radio" name={name} className="sr-only" checked={checked} onChange={onChoose} />
			<span className="flex items-baseline justify-between gap-3 font-medium">
				{title}
				{end ? (
					<span className="text-xs font-normal text-muted-foreground tabular-nums">{end}</span>
				) : null}
			</span>
			<span className="block text-muted-foreground">{hint}</span>
		</label>
	);
}
