'use client';

// The components placed in a promotion, in slot order (issue 77), dragged by their handles into
// another order with dnd kit. A component takes the slot at its new place; the HTML stays as it
// is. From the keyboard: Space or Enter on a handle, the arrow keys, then Space or Enter again.
import { RestrictToVerticalAxis } from '@dnd-kit/abstract/modifiers';
import { Accessibility } from '@dnd-kit/dom';
import { DragDropProvider } from '@dnd-kit/react';
import { isSortable, useSortable } from '@dnd-kit/react/sortable';
import { GripVerticalIcon, OctagonXIcon, TriangleAlertIcon, type LucideIcon } from 'lucide-react';
import { componentTitle, type PlacedComponent, type StudioProblem } from '@/lib/interactive/studio';
import { cn } from '@/lib/utils';

/**
 * An ID for each placed component. They have none of their own, and two can be the same; moving
 * one keeps its object, so the object tells them apart.
 */
const ids = new WeakMap<PlacedComponent, string>();
let made = 0;
function idOf(placed: PlacedComponent) {
	let id = ids.get(placed);
	if (id === undefined) {
		id = `placed-${++made}`;
		ids.set(placed, id);
	}
	return id;
}

type Entity = { id: unknown; data: { title?: string } } | null;
const titleOf = (entity: Entity) => entity?.data.title ?? 'Component';

/** What screen readers hear. `configure` takes anything, so its type is named here. */
const spoken: ConstructorParameters<typeof Accessibility>[1] = {
	screenReaderInstructions: {
		draggable:
			'To move this component, press Space or Enter, use the arrow keys, then press Space or Enter again. Press Escape to cancel.'
	},
	announcements: {
		dragstart: ({ operation: { source } }) => `Picked up ${titleOf(source)}.`,
		dragover: ({ operation: { source } }) =>
			isSortable(source) ? `${titleOf(source)} is at place ${source.index + 1}.` : undefined,
		dragend: ({ operation: { source }, canceled }) =>
			canceled
				? `${titleOf(source)} is back where it was.`
				: isSortable(source)
					? `${titleOf(source)} is now component ${source.index + 1}.`
					: undefined
	}
};
const accessibility = Accessibility.configure(spoken);

export function PlacedList({
	manifest,
	problems,
	iconOf,
	onSelect,
	onMove
}: {
	manifest: readonly PlacedComponent[];
	problems: readonly StudioProblem[];
	iconOf: (name: string) => LucideIcon;
	onSelect: (index: number) => void;
	onMove: (from: number, to: number) => void;
}) {
	return (
		<DragDropProvider
			plugins={(defaults) => [...defaults, accessibility]}
			onDragEnd={({ canceled, operation: { source } }) => {
				if (canceled || !isSortable(source)) return;
				if (source.initialIndex !== source.index) onMove(source.initialIndex, source.index);
			}}
		>
			<ol className="grid gap-1.5">
				{manifest.map((placed, index) => {
					const own = problems.filter((p) => p.component === index);
					const id = idOf(placed);
					return (
						<Row
							key={id}
							id={id}
							index={index}
							title={componentTitle(placed.name)}
							icon={iconOf(placed.name)}
							level={
								own.some((p) => p.level === 'blocking') ? 'blocking' : own.length ? 'warning' : null
							}
							movable={manifest.length > 1}
							onSelect={() => onSelect(index)}
						/>
					);
				})}
			</ol>
		</DragDropProvider>
	);
}

function Row({
	id,
	index,
	title,
	icon: Icon,
	level,
	movable,
	onSelect
}: {
	id: string;
	index: number;
	title: string;
	icon: LucideIcon;
	level: StudioProblem['level'] | null;
	/** Whether there is another place to move it to. */
	movable: boolean;
	onSelect: () => void;
}) {
	const { ref, handleRef, isDragging } = useSortable({
		id,
		index,
		data: { title },
		disabled: !movable,
		modifiers: [RestrictToVerticalAxis]
	});
	return (
		<li
			ref={ref}
			className={cn(
				'flex items-center rounded-lg border bg-background hover:bg-accent/60',
				isDragging && 'shadow-md'
			)}
		>
			{movable ? (
				<button
					type="button"
					ref={handleRef}
					aria-label={`Move ${title}, component ${index + 1}`}
					className="cursor-grab touch-none self-stretch rounded-s-lg ps-2 pe-1 text-muted-foreground hover:text-foreground active:cursor-grabbing"
				>
					<GripVerticalIcon className="size-4" aria-hidden />
				</button>
			) : null}
			<button
				type="button"
				onClick={onSelect}
				className={cn(
					'flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2.5 text-start',
					movable && 'ps-1'
				)}
			>
				<span className="w-4 text-center text-xs text-muted-foreground tabular-nums">
					{index + 1}
				</span>
				<Icon className="size-4" aria-hidden />
				<span className="flex-1 text-sm font-medium">{title}</span>
				{level === 'blocking' ? (
					<OctagonXIcon aria-label="Has a problem" className="size-4 text-destructive" />
				) : level === 'warning' ? (
					<TriangleAlertIcon aria-label="Has a warning" className="size-4 text-amber-600" />
				) : null}
			</button>
		</li>
	);
}
