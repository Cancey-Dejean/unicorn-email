'use client';

// Choices as rows with a checkbox, a name and a line on what it means; the whole row is the
// target. `counts` is for publishers only: subscribers aren't shown how many chose what.
import { useId } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { countLabel, toggled, type Choice } from './audience';

export function CheckRows({
	label,
	choices,
	value,
	onChange,
	counts = false
}: {
	label: string;
	choices: Choice[];
	value: string[];
	onChange: (value: string[]) => void;
	counts?: boolean;
}) {
	const id = useId();
	return (
		<ul aria-label={label} className="divide-y rounded-lg border">
			{choices.map((choice) => (
				<li key={choice.id}>
					<label
						htmlFor={`${id}-${choice.id}`}
						className="flex cursor-pointer items-start gap-3 p-3 text-sm hover:bg-accent/40"
					>
						<Checkbox
							id={`${id}-${choice.id}`}
							className="mt-0.5"
							checked={value.includes(choice.id)}
							onCheckedChange={() => onChange(toggled(value, choice.id))}
						/>
						<span className="min-w-0 flex-1">
							<span className="block font-medium">{choice.name}</span>
							{counts ? null : <span className="block text-muted-foreground">{choice.says}</span>}
						</span>
						{counts ? (
							<span className="text-xs leading-5 text-muted-foreground tabular-nums">
								{countLabel(choice.count)}
							</span>
						) : null}
					</label>
				</li>
			))}
		</ul>
	);
}
