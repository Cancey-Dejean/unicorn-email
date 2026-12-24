'use client';

// The components panel down the right of the studio editor (issue 77; design 29, option 1): the
// components placed in this promotion in slot order, Insert, the problems at the top, and the
// chosen component's props with its "For designers" notes a tab away.
import {
	ChevronLeftIcon,
	GalleryHorizontalIcon,
	ListChecksIcon,
	ListCollapseIcon,
	OctagonXIcon,
	PanelTopIcon,
	PlusIcon,
	PuzzleIcon,
	SquareSplitHorizontalIcon,
	TimerIcon,
	Trash2Icon,
	TriangleAlertIcon,
	XIcon,
	type LucideIcon
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { registry, type RegistryEntry } from '@/lib/interactive/registry';
import {
	componentTitle,
	type InteractiveDraft,
	type StudioProblem
} from '@/lib/interactive/studio';
import { studioDocs } from '@/lib/interactive/studio-docs';
import { cn } from '@/lib/utils';
import { ForDesigners } from './for-designers';
import { PropsForm } from './props-form';

const icons: Record<string, LucideIcon> = {
	countdown: TimerIcon,
	carousel: GalleryHorizontalIcon,
	accordion: ListCollapseIcon,
	tabs: PanelTopIcon,
	quiz: ListChecksIcon,
	'before-after': SquareSplitHorizontalIcon
};
const iconOf = (name: string) => icons[name] ?? PuzzleIcon;

/** The components a designer may insert: every registry entry not withdrawn. */
const insertable = registry.filter((entry) => !entry.withdrawn);

export function ComponentsPanel({
	interactive,
	problems,
	selected,
	onSelect,
	onInsert,
	onRemove,
	onChangeProps,
	onGo,
	onMakeStatic,
	onClose
}: {
	/** Undefined while the draft is static: the panel then offers to insert the first one. */
	interactive: InteractiveDraft | undefined;
	problems: readonly StudioProblem[];
	selected: number | null;
	onSelect: (index: number | null) => void;
	onInsert: (entry: RegistryEntry) => void;
	onRemove: (index: number) => void;
	onChangeProps: (index: number, props: unknown) => void;
	/** Goes to a problem that isn't one component's: the HTML or the static version. */
	onGo: (problem: StudioProblem) => void;
	onMakeStatic: () => void;
	/** Closes the panel; offered only while the draft is static. */
	onClose?: () => void;
}) {
	const [tab, setTab] = useState('props');
	const manifest = interactive?.manifest ?? [];
	const item = selected === null ? undefined : manifest[selected];
	const entry = item && registry.find((e) => e.name === item.name && e.version === item.version);
	const blocking = problems.filter((p) => p.level === 'blocking');

	const go = (problem: StudioProblem) => {
		if (problem.component === undefined) onGo(problem);
		else {
			onSelect(problem.component);
			setTab('props');
		}
	};

	return (
		<aside
			aria-label="Components"
			className="m-2 ms-1 flex w-80 shrink-0 flex-col overflow-hidden rounded-2xl border bg-background max-lg:hidden"
		>
			{problems.length ? (
				<div
					className={cn(
						'm-3 mb-0 grid max-h-64 gap-2 overflow-y-auto rounded-lg border p-3',
						blocking.length
							? 'border-destructive/30 bg-destructive/5'
							: 'border-amber-300 bg-amber-50 dark:bg-amber-950/30'
					)}
				>
					<p className="flex items-center gap-2 text-sm font-medium">
						{blocking.length ? (
							<OctagonXIcon className="size-4 text-destructive" />
						) : (
							<TriangleAlertIcon className="size-4 text-amber-600" />
						)}
						{blocking.length
							? `${blocking.length} to fix before publishing`
							: `${problems.length} ${problems.length === 1 ? 'warning' : 'warnings'}`}
					</p>
					<ProblemList problems={problems} onGo={go} />
				</div>
			) : null}

			{item && selected !== null ? (
				<>
					<div className="flex items-center gap-1 border-b p-2">
						<Button variant="ghost" size="sm" onClick={() => onSelect(null)}>
							<ChevronLeftIcon />
							All components
						</Button>
						<Button
							variant="ghost"
							size="icon-sm"
							className="ms-auto"
							aria-label={`Remove ${componentTitle(item.name)}`}
							title="Remove it and its slot"
							onClick={() => onRemove(selected)}
						>
							<Trash2Icon />
						</Button>
					</div>
					<div className="flex items-baseline gap-2 px-4 pt-3">
						<h2 className="text-sm font-semibold">
							{selected + 1} · {componentTitle(item.name)}
						</h2>
						<span className="font-mono text-[11px] text-muted-foreground">
							{item.name}@{item.version}
						</span>
					</div>
					<Tabs
						value={tab}
						onValueChange={(value) => setTab(String(value))}
						className="min-h-0 flex-1"
					>
						<TabsList className="mx-4 mt-2 w-[calc(100%-2rem)]">
							<TabsTrigger value="props">Props</TabsTrigger>
							<TabsTrigger value="designers">For designers</TabsTrigger>
						</TabsList>
						<ScrollArea className="min-h-0 flex-1">
							<TabsContent value="props" className="p-4">
								{entry ? (
									<PropsForm
										name={item.name}
										schema={entry.props}
										value={item.props}
										problems={problems.filter((p) => p.component === selected)}
										onChange={(props) => onChangeProps(selected, props)}
									/>
								) : (
									<p className="text-sm text-muted-foreground">
										This version isn’t in the registry, so its props can’t be edited. Remove it and
										insert an approved one.
									</p>
								)}
							</TabsContent>
							<TabsContent value="designers" className="p-4">
								<ForDesigners name={item.name} />
							</TabsContent>
						</ScrollArea>
					</Tabs>
				</>
			) : (
				<ScrollArea className="min-h-0 flex-1">
					<div className="grid gap-4 p-4">
						<div className="flex items-center gap-1">
							<h2 className="text-sm font-semibold">In this promotion</h2>
							<InsertPopover
								onInsert={(entry) => {
									setTab('props');
									onInsert(entry);
								}}
							/>
							{onClose ? (
								<Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
									<XIcon />
								</Button>
							) : null}
						</div>
						{manifest.length ? (
							<ol className="grid gap-1.5">
								{manifest.map((placed, index) => {
									const Icon = iconOf(placed.name);
									const own = problems.filter((p) => p.component === index);
									const level = own.some((p) => p.level === 'blocking')
										? 'blocking'
										: own.length
											? 'warning'
											: null;
									return (
										<li key={index}>
											<button
												type="button"
												onClick={() => {
													onSelect(index);
													setTab('props');
												}}
												className="flex w-full items-center gap-3 rounded-lg border p-2.5 text-start hover:bg-accent/60"
											>
												<span className="w-4 text-center text-xs text-muted-foreground tabular-nums">
													{index + 1}
												</span>
												<Icon className="size-4" aria-hidden />
												<span className="flex-1 text-sm font-medium">
													{componentTitle(placed.name)}
												</span>
												{level === 'blocking' ? (
													<OctagonXIcon
														aria-label="Has a problem"
														className="size-4 text-destructive"
													/>
												) : level === 'warning' ? (
													<TriangleAlertIcon
														aria-label="Has a warning"
														className="size-4 text-amber-600"
													/>
												) : null}
											</button>
										</li>
									);
								})}
							</ol>
						) : (
							<p className="text-sm text-muted-foreground">
								{interactive
									? 'No components placed.'
									: 'Insert a component to make this an interactive promotion. It goes at the cursor in your HTML.'}
							</p>
						)}
						{manifest.length ? (
							<p className="text-xs text-muted-foreground">
								Numbered in slot order: component 1 fills the first {'<unicorn-slot>'} in your HTML.
							</p>
						) : null}
						{interactive ? <MakeStatic interactive={interactive} onConfirm={onMakeStatic} /> : null}
						<details className="group rounded-lg border p-3">
							<summary className="cursor-pointer text-sm font-medium">For designers</summary>
							<div className="pt-3">
								<ForDesigners />
							</div>
						</details>
					</div>
				</ScrollArea>
			)}
		</aside>
	);
}

function InsertPopover({ onInsert }: { onInsert: (entry: RegistryEntry) => void }) {
	const [open, setOpen] = useState(false);
	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger render={<Button size="sm" variant="outline" className="ms-auto" />}>
				<PlusIcon />
				Insert
			</PopoverTrigger>
			<PopoverContent align="end" className="w-96 max-w-[calc(100vw-1rem)]">
				<p className="mb-3 text-xs text-muted-foreground">
					Adds a slot at the cursor in your HTML and the component in the same place in this list.
				</p>
				<ul className="grid gap-2">
					{insertable.map((entry) => {
						const Icon = iconOf(entry.name);
						const docs = studioDocs[entry.name];
						return (
							<li
								key={`${entry.name}@${entry.version}`}
								className="flex items-start gap-3 rounded-lg border bg-background p-3"
							>
								<span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted">
									<Icon className="size-4" aria-hidden />
								</span>
								<div className="grid min-w-0 flex-1 gap-0.5">
									<p className="flex items-center gap-2 text-sm font-medium">
										{componentTitle(entry.name)}
										<span className="font-mono text-[11px] font-normal text-muted-foreground">
											{entry.version}
										</span>
									</p>
									{docs ? <p className="text-xs text-muted-foreground">{docs.summary}</p> : null}
								</div>
								<Button
									variant="outline"
									size="sm"
									aria-label={`Insert ${componentTitle(entry.name)}`}
									onClick={() => {
										setOpen(false);
										onInsert(entry);
									}}
								>
									<PlusIcon />
									Insert
								</Button>
							</li>
						);
					})}
				</ul>
			</PopoverContent>
		</Popover>
	);
}

/** The problems, each with where it is and a button to go there. */
function ProblemList({
	problems,
	onGo
}: {
	problems: readonly StudioProblem[];
	onGo: (problem: StudioProblem) => void;
}) {
	return (
		<ul className="grid gap-2">
			{problems.map((p) => (
				<li key={p.id} className="flex items-start gap-2.5 text-sm">
					{p.level === 'blocking' ? (
						<OctagonXIcon
							aria-label="Must fix"
							className="mt-0.5 size-4 shrink-0 text-destructive"
						/>
					) : (
						<TriangleAlertIcon
							aria-label="Worth fixing"
							className="mt-0.5 size-4 shrink-0 text-amber-600"
						/>
					)}
					<div className="grid min-w-0 flex-1 gap-0.5">
						<p className="font-medium">{p.title}</p>
						{p.detail !== `${p.title}.` ? (
							<p className="text-xs text-muted-foreground">{p.detail}</p>
						) : null}
						<p className="font-mono text-[11px] text-muted-foreground">{p.where}</p>
					</div>
					{p.id === 'none' ? null : (
						<Button variant="ghost" size="xs" onClick={() => onGo(p)}>
							Go to
						</Button>
					)}
				</li>
			))}
		</ul>
	);
}

/** Back to a static promotion, asking first when that throws work away. */
function MakeStatic({
	interactive,
	onConfirm
}: {
	interactive: InteractiveDraft;
	onConfirm: () => void;
}) {
	const [asking, setAsking] = useState(false);
	const losing = interactive.manifest.length > 0 || interactive.fallbackHtml.trim() !== '';
	return (
		<>
			<Button
				variant="ghost"
				size="sm"
				className="justify-self-start text-muted-foreground"
				onClick={() => (losing ? setAsking(true) : onConfirm())}
			>
				Make it a static promotion
			</Button>
			<Dialog open={asking} onOpenChange={setAsking}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Make it a static promotion?</DialogTitle>
						<DialogDescription>
							Its components, their slots in the HTML and its static version are removed. You can
							get them back from History if they were saved as a version.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button
							variant="destructive"
							onClick={() => {
								setAsking(false);
								onConfirm();
							}}
						>
							Make it static
						</Button>
						<Button onClick={() => setAsking(false)}>Keep it interactive</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
