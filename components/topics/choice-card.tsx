'use client';

// One of two either-or choices as a card, like the Publish panel's Now and Later.
import { cn } from '@/lib/utils';

export function ChoiceCard({
	name,
	checked,
	onChoose,
	title,
	hint
}: {
	/** The radio group's name. */
	name: string;
	checked: boolean;
	onChoose: () => void;
	title: string;
	hint: string;
}) {
	return (
		<label
			className={cn(
				'cursor-pointer rounded-lg border p-3 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring',
				checked && 'border-primary bg-accent/50'
			)}
		>
			<input type="radio" name={name} className="sr-only" checked={checked} onChange={onChoose} />
			<span className="block font-medium">{title}</span>
			<span className="block text-muted-foreground">{hint}</span>
		</label>
	);
}
