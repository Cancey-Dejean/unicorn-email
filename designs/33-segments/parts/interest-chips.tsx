'use client';

// Choices as chips that turn on and off: filled, with a tick, when chosen.
import { CheckIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Choice } from './audience';

export function InterestChips({
	label,
	choices,
	value,
	onToggle,
	end,
	small = false
}: {
	label: string;
	choices: Choice[];
	value: string[];
	onToggle: (id: string) => void;
	/** A count after the name, for publishers. */
	end?: (choice: Choice) => string;
	small?: boolean;
}) {
	return (
		<ul aria-label={label} className="flex flex-wrap gap-2">
			{choices.map((choice) => {
				const on = value.includes(choice.id);
				return (
					<li key={choice.id}>
						<button
							type="button"
							aria-pressed={on}
							onClick={() => onToggle(choice.id)}
							className={cn(
								'inline-flex items-center gap-1.5 rounded-full border font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
								small ? 'px-2.5 py-1 text-xs' : 'px-4 py-2 text-sm',
								on
									? 'border-primary bg-primary text-primary-foreground'
									: 'bg-background hover:bg-accent'
							)}
						>
							{on ? <CheckIcon aria-hidden className={small ? 'size-3' : 'size-4'} /> : null}
							{choice.name}
							{end ? (
								<span
									className={cn(
										'font-normal tabular-nums',
										on ? 'text-primary-foreground/80' : 'text-muted-foreground'
									)}
								>
									{end(choice)}
								</span>
							) : null}
						</button>
					</li>
				);
			})}
		</ul>
	);
}
