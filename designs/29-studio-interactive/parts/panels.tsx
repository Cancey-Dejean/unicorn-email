'use client';

// Pieces every option uses: the editor's slim bar (07, option 4), the list of components a
// designer can place, the problems, the "For designers" notes and the Publish panel with its
// checks. Each option arranges them its own way.
import {
	CheckIcon,
	ChevronDownIcon,
	ChevronLeftIcon,
	CircleAlertIcon,
	GalleryHorizontalIcon,
	ListCollapseIcon,
	OctagonXIcon,
	PlusIcon,
	TimerIcon,
	TriangleAlertIcon,
	type LucideIcon
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { catalog, catalogEntry, type ComponentName, type Problem, type Studio } from './state';

export const componentIcons: Record<ComponentName, LucideIcon> = {
	countdown: TimerIcon,
	carousel: GalleryHorizontalIcon,
	accordion: ListCollapseIcon
};

/** The editor's one bar: back and name on the left, `middle` centred, save state and Publish. */
export function EditorBar({ studio, middle }: { studio: Studio; middle?: ReactNode }) {
	return (
		<header className="grid h-14 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-3">
			<div className="flex min-w-0 items-center gap-1">
				<Button variant="ghost" size="icon-sm" aria-label="Back to promotions">
					<ChevronLeftIcon />
				</Button>
				<Button variant="ghost" size="sm" className="min-w-0 shrink font-medium">
					<span className="truncate">Winter Collection</span>
					<ChevronDownIcon className="text-muted-foreground" />
				</Button>
				<Badge variant="outline" className="max-md:hidden">
					Interactive
				</Badge>
			</div>
			<div className="flex items-center gap-2">{middle}</div>
			<div className="flex items-center justify-end gap-3">
				<span className="text-xs text-muted-foreground max-sm:hidden">Saved</span>
				<PublishPanel studio={studio} />
			</div>
		</header>
	);
}

/** Every component in the registry the designer may place, each with Insert. */
export function ComponentList({
	onInsert,
	compact
}: {
	onInsert: (name: ComponentName) => void;
	compact?: boolean;
}) {
	return (
		<ul className="grid gap-2">
			{catalog.map((c) => {
				const Icon = componentIcons[c.name];
				return (
					<li key={c.name} className="flex items-start gap-3 rounded-lg border bg-background p-3">
						<span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted">
							<Icon className="size-4" />
						</span>
						<div className="grid min-w-0 flex-1 gap-0.5">
							<p className="flex items-center gap-2 text-sm font-medium">
								{c.title}
								<span className="font-mono text-[11px] font-normal text-muted-foreground">
									{c.version}
								</span>
							</p>
							{compact ? null : <p className="text-xs text-muted-foreground">{c.summary}</p>}
						</div>
						<Button
							variant="outline"
							size="sm"
							aria-label={`Insert ${c.title}`}
							onClick={() => onInsert(c.name)}
						>
							<PlusIcon />
							Insert
						</Button>
					</li>
				);
			})}
		</ul>
	);
}

/** The problems, each with where it is and a button to go there. */
export function ProblemList({
	problems,
	onGo,
	className
}: {
	problems: Problem[];
	onGo?: (problem: Problem) => void;
	className?: string;
}) {
	if (problems.length === 0)
		return (
			<p className={cn('flex items-center gap-2 text-sm text-muted-foreground', className)}>
				<CheckIcon className="size-4 text-emerald-600" />
				No problems. Every component passes its schema and the static version is written.
			</p>
		);
	return (
		<ul className={cn('grid gap-2', className)}>
			{problems.map((p) => (
				<li key={p.id} className="flex items-start gap-2.5 text-sm">
					{p.level === 'blocking' ? (
						<OctagonXIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
					) : (
						<TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-amber-600" />
					)}
					<div className="grid min-w-0 flex-1 gap-0.5">
						<p className="font-medium">{p.title}</p>
						<p className="text-xs text-muted-foreground">{p.detail}</p>
						<p className="font-mono text-[11px] text-muted-foreground">{p.where}</p>
					</div>
					{onGo ? (
						<Button variant="ghost" size="xs" onClick={() => onGo(p)}>
							Go to
						</Button>
					) : null}
				</li>
			))}
		</ul>
	);
}

/** What a designer needs to know about one component, or about interactive promotions. */
export function ForDesigners({ name }: { name?: ComponentName }) {
	const c = name ? catalogEntry(name) : undefined;
	return (
		<div className="grid gap-4 text-sm">
			{c ? (
				<>
					<p className="text-muted-foreground">
						Your CSS can’t reach inside a component. Style it from the slot with these custom
						properties and parts.
					</p>
					<div className="grid gap-4 sm:grid-cols-2">
						<Names title="Custom properties" items={c.properties} />
						<Names title="Parts" items={c.parts} />
					</div>
					<pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs leading-relaxed">
						{c.css}
					</pre>
					<Names title="Reports" items={c.events} />
					<div className="grid gap-1">
						<h3 className="text-xs font-medium">In the static version</h3>
						<p className="text-xs text-muted-foreground">{c.fallback}</p>
					</div>
					<Separator />
				</>
			) : null}
			<dl className="grid gap-2.5">
				{notes.map((n) => (
					<div key={n.label}>
						<dt className="text-xs font-medium">{n.label}</dt>
						<dd className="text-xs text-muted-foreground">{n.text}</dd>
					</div>
				))}
			</dl>
		</div>
	);
}

const notes = [
	{
		label: 'Only approved components',
		text: 'You place components Unicorn Email has reviewed and set their props. No script you write ever runs, so there’s nothing to upload.'
	},
	{
		label: 'Slots',
		text: 'Each component goes where an empty <unicorn-slot> is in your HTML, in order: the first component in the first slot. A slot keeps no attributes or content.'
	},
	{
		label: 'The static version',
		text: 'Required before you publish. Readers see it with script off, when interactive promotions are switched off, or when a component is withdrawn.'
	},
	{
		label: 'Reduced motion',
		text: 'Each component calms its own motion for readers who ask. Preview it with the Reduced motion switch.'
	},
	{
		label: 'What’s reported',
		text: 'Only the events a component lists, by name. Never what a reader typed or chose.'
	}
];

function Names({ title, items }: { title: string; items: { name: string; note: string }[] }) {
	return (
		<div className="grid gap-1.5">
			<h3 className="text-xs font-medium">{title}</h3>
			<ul className="grid gap-1">
				{items.map((i) => (
					<li key={i.name} className="text-xs">
						<code className="font-mono">{i.name}</code>
						<span className="text-muted-foreground"> · {i.note}</span>
					</li>
				))}
			</ul>
		</div>
	);
}

/** Publish, with the interactive checks in the panel (07's Publish panel, two checks added). */
export function PublishPanel({ studio }: { studio: Studio }) {
	const componentsOk = !studio.problems.some(
		(p) => p.component !== undefined && p.level === 'blocking'
	);
	const fallbackOk = studio.fallback.trim() !== '';
	const rows = [
		{
			label: 'Components',
			ok: componentsOk,
			text: componentsOk
				? `${studio.placed.length} placed, ${studio.slots} slots, every prop passes`
				: 'A component’s props need fixing'
		},
		{
			label: 'Static version',
			ok: fallbackOk,
			text: fallbackOk ? 'Written' : 'Required before publishing'
		},
		{ label: 'HTML and CSS', ok: true, text: 'Sanitized with no changes' }
	];
	return (
		<Popover>
			<PopoverTrigger render={<Button size="sm" />}>Publish</PopoverTrigger>
			<PopoverContent align="end" sideOffset={8} className="w-96 max-w-[calc(100vw-1rem)] p-0">
				<div className="grid gap-1 p-4">
					<h2 className="text-base font-semibold">Publish this promotion</h2>
					<p className="text-sm text-muted-foreground">
						Readers get the interactive version where it can run, and the static version everywhere
						else.
					</p>
				</div>
				<ul className="grid gap-2 border-t px-4 py-3">
					{rows.map((r) => (
						<li key={r.label} className="flex items-center gap-2 text-sm">
							{r.ok ? (
								<CheckIcon className="size-4 text-emerald-600" />
							) : (
								<CircleAlertIcon className="size-4 text-destructive" />
							)}
							<span className="font-medium">{r.label}</span>
							<span className="ms-auto text-xs text-muted-foreground">{r.text}</span>
						</li>
					))}
				</ul>
				<div className="border-t p-4">
					<Button className="w-full" disabled={studio.blocking > 0}>
						{studio.blocking > 0 ? `${studio.blocking} to fix before publishing` : 'Continue'}
					</Button>
				</div>
			</PopoverContent>
		</Popover>
	);
}
