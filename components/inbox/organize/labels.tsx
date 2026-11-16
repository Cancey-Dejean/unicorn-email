'use client';

// Labels in the inbox (issue 72, design 24 option 3): the chip on a row, and the list for
// labelling. The list filters as you type, ticks the labels every chosen promotion already has,
// and offers Create for a new name. Choosing toggles straight away.
import { useMutation } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { ConvexError } from 'convex/values';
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
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { cn } from '@/lib/utils';

export type Label = FunctionReturnType<typeof api.labels.list>[number];

export const labelDot: Record<Label['color'], string> = {
	sky: 'bg-sky-500',
	amber: 'bg-amber-500',
	rose: 'bg-rose-500',
	emerald: 'bg-emerald-500',
	violet: 'bg-violet-500',
	stone: 'bg-stone-500'
};

export function LabelDot({ color, className }: { color: Label['color']; className?: string }) {
	return (
		<span
			className={cn('size-2 shrink-0 rounded-full', labelDot[color], className)}
			aria-hidden="true"
		/>
	);
}

export function LabelChip({ label }: { label: Label }) {
	return (
		<span className="inline-flex max-w-32 shrink-0 items-center gap-1 rounded-full border px-1.5 py-px text-[11px] text-muted-foreground">
			<LabelDot color={label.color} className="size-1.5" />
			<span className="truncate">{label.name}</span>
		</span>
	);
}

const refusals: Record<string, string> = {
	DUPLICATE: 'You already have a label with that name.',
	TOO_MANY: 'That’s as many labels as you can have, or as one promotion can take.',
	INVALID_NAME: 'Label names are up to 30 characters.'
};

/** What went wrong, in words, for a refusal the list can explain. */
function explain(error: unknown) {
	const code = error instanceof ConvexError ? (error.data as { code?: string }).code : undefined;
	return (code && refusals[code]) ?? 'That didn’t work. Try again.';
}

export function LabelList({
	labels,
	deliveryIds,
	applied,
	onDone
}: {
	labels: Label[];
	deliveryIds: Id<'inboxDeliveries'>[];
	/** Whether every chosen promotion already has the label. */
	applied: (labelId: Id<'labels'>) => boolean;
	/** After creating a label, which also applies it. */
	onDone?: () => void;
}) {
	const apply = useMutation(api.labels.apply);
	const create = useMutation(api.labels.create);
	const [name, setName] = useState('');
	const [problem, setProblem] = useState<string | null>(null);
	const typed = name.trim();
	const exists = labels.some((l) => l.name.toLowerCase() === typed.toLowerCase());

	async function run(task: () => Promise<unknown>) {
		setProblem(null);
		try {
			await task();
			return true;
		} catch (error) {
			setProblem(explain(error));
			return false;
		}
	}

	return (
		<Command className="rounded-none bg-transparent">
			<CommandInput
				value={name}
				onValueChange={setName}
				placeholder="Label as…"
				aria-label="Label name"
			/>
			<CommandList>
				<CommandEmpty>{labels.length ? 'No label by that name.' : 'No labels yet.'}</CommandEmpty>
				<CommandGroup
					heading={deliveryIds.length > 1 ? `${deliveryIds.length} promotions` : undefined}
				>
					{labels.map((label) => {
						const on = applied(label._id);
						return (
							<CommandItem
								key={label._id}
								value={label.name}
								data-checked={on}
								onSelect={() => void run(() => apply({ deliveryIds, labelId: label._id, on: !on }))}
							>
								<LabelDot color={label.color} />
								<span className="flex-1 truncate">{label.name}</span>
								<span className="sr-only">{on ? '(on)' : ''}</span>
							</CommandItem>
						);
					})}
					{typed && !exists ? (
						<CommandItem
							value={`create ${typed}`}
							onSelect={async () => {
								const done = await run(async () => {
									const labelId = await create({ name: typed });
									if (deliveryIds.length) await apply({ deliveryIds, labelId, on: true });
								});
								if (done) {
									setName('');
									onDone?.();
								}
							}}
						>
							<PlusIcon aria-hidden="true" />
							Create “{typed}”
						</CommandItem>
					) : null}
				</CommandGroup>
			</CommandList>
			{problem ? (
				<p role="alert" className="border-t px-3 py-2 text-xs text-destructive">
					{problem}
				</p>
			) : null}
		</Command>
	);
}
