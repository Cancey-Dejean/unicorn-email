'use client';

// Labelling: a filterable list of labels with a tick on the ones the promotions already have,
// and Create when the name typed isn't one yet. Choosing toggles straight away; the arrow keys
// and Enter work as in the command palette.
import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList
} from '@/components/ui/command';
import { cn } from '@/lib/utils';
import type { OrganizedInbox } from './org-state';

export function LabelList({
	org,
	ids,
	onDone
}: {
	org: OrganizedInbox;
	ids: number[];
	/** After creating a label, which also applies it. */
	onDone?: () => void;
}) {
	const [name, setName] = useState('');
	const exists = org.labels.some((l) => l.name.toLowerCase() === name.trim().toLowerCase());
	return (
		<Command className="rounded-none bg-transparent">
			<CommandInput
				value={name}
				onValueChange={setName}
				placeholder="Label as…"
				aria-label="Label name"
			/>
			<CommandList>
				<CommandEmpty>No labels yet.</CommandEmpty>
				<CommandGroup heading={ids.length > 1 ? `${ids.length} promotions` : undefined}>
					{org.labels.map((label) => {
						const on = org.hasLabel(ids, label.id);
						return (
							<CommandItem
								key={label.id}
								value={label.name}
								data-checked={on}
								onSelect={() => org.toggleLabel(ids, label.id)}
							>
								<span className={cn('size-2 rounded-full', label.color)} aria-hidden="true" />
								<span className="flex-1">{label.name}</span>
								<span className="sr-only">{on ? '(applied)' : ''}</span>
							</CommandItem>
						);
					})}
					{name.trim() && !exists ? (
						<CommandItem
							value={`create ${name}`}
							onSelect={() => {
								org.createLabel(name.trim(), ids);
								setName('');
								onDone?.();
							}}
						>
							<PlusIcon aria-hidden="true" />
							Create “{name.trim()}”
						</CommandItem>
					) : null}
				</CommandGroup>
			</CommandList>
		</Command>
	);
}
