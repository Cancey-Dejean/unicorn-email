'use client';

// 29 Interactive studio · Option 2: Tabs beside the code
//
// Everything stays in the code card. Beside HTML and CSS sit two more tabs: Components, the
// props of each component in slot order, and Static version, the HTML readers get without
// script. The preview has a three-way switch (interactive, reduced motion, static), and a strip
// under it holds the problems and a runtime log of what mounted where.
//
// Mobbin references (researched through the Mobbin MCP):
// - Customer.io — https://mobbin.com/screens/7ff655ef-4321-4fbe-9b8a-809b501ab805
//   Taken: the email's versions (HTML, Text, AMP) as tabs over one code editor, and a strip of
//   Problems, Links and the like under the preview.
// - Databricks — https://mobbin.com/screens/bc851bab-0aaf-4cb2-a096-d2ccc6990c20
//   Taken: an issues panel under the work with a count of errors and warnings, each row one issue.
// - Retool — https://mobbin.com/screens/acd88db5-849e-41a5-9fc5-3e1255759803
//   Taken: a component's settings as stacked sections, its list of entries editable in place.
import {
	ChevronDownIcon,
	ChevronUpIcon,
	OctagonXIcon,
	PlusIcon,
	Trash2Icon,
	TriangleAlertIcon
} from 'lucide-react';
import { useState } from 'react';
import { CodeEditor } from '@/components/code-editor';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger
} from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { EditorBar, ForDesigners, ProblemList, componentIcons } from './parts/panels';
import { Preview } from './parts/preview';
import { PropsForm } from './parts/props-form';
import { catalog, catalogEntry, scenes, useStudio, type Studio } from './parts/state';

type File = 'html' | 'css' | 'components' | 'static';
type Show = 'interactive' | 'reduced' | 'static';

export default function TabsBesideTheCode() {
	const studio = useStudio();
	const [file, setFile] = useState<File>('components');

	return (
		<>
			<Controls value={studio.scene} onChange={studio.setScene} views={scenes} />
			<div className="flex h-svh flex-col bg-muted/60">
				<EditorBar studio={studio} />
				<main className="min-h-0 flex-1">
					<ResizablePanelGroup orientation="horizontal">
						<ResizablePanel defaultSize="45" minSize="30">
							<CodeCard studio={studio} file={file} setFile={setFile} />
						</ResizablePanel>
						<ResizableHandle aria-label="Resize panels" className="bg-transparent" />
						<ResizablePanel defaultSize="55" minSize="30">
							<PreviewCard studio={studio} onGo={setFile} />
						</ResizablePanel>
					</ResizablePanelGroup>
				</main>
			</div>
		</>
	);
}

function CodeCard({
	studio,
	file,
	setFile
}: {
	studio: Studio;
	file: File;
	setFile: (file: File) => void;
}) {
	const componentProblems = studio.problems.filter(
		(p) => p.component !== undefined && p.level === 'blocking'
	).length;
	return (
		<div className="h-full p-2 pe-1">
			<div className="flex h-full flex-col overflow-hidden rounded-2xl border bg-background">
				<div className="flex h-10 shrink-0 items-center border-b px-2">
					<Tabs value={file} onValueChange={(v) => setFile(v as File)}>
						<TabsList aria-label="File" className="h-8">
							<TabsTrigger value="html">HTML</TabsTrigger>
							<TabsTrigger value="css">CSS</TabsTrigger>
							<TabsTrigger value="components">
								Components
								<Badge
									variant={componentProblems ? 'destructive' : 'secondary'}
									className="h-4 px-1.5 text-[10px] tabular-nums"
								>
									{componentProblems || studio.placed.length}
								</Badge>
							</TabsTrigger>
							<TabsTrigger value="static">
								Static version
								{studio.fallback.trim() === '' ? (
									<span aria-label="required" className="size-1.5 rounded-full bg-destructive" />
								) : null}
							</TabsTrigger>
						</TabsList>
					</Tabs>
				</div>
				<div className="min-h-0 flex-1">
					{file === 'html' ? (
						<CodeEditor
							value={studio.html}
							onChange={studio.setHtml}
							language="html"
							label="Interactive version HTML"
						/>
					) : file === 'css' ? (
						<CodeEditor
							value={studio.css}
							onChange={studio.setCss}
							language="css"
							label="CSS, shared by both versions"
						/>
					) : file === 'components' ? (
						<ComponentsTab studio={studio} />
					) : (
						<StaticTab studio={studio} />
					)}
				</div>
			</div>
		</div>
	);
}

function ComponentsTab({ studio }: { studio: Studio }) {
	const [open, setOpen] = useState<number[]>(studio.selected === null ? [] : [studio.selected]);
	const isOpen = (i: number) => open.includes(i) || studio.selected === i;
	const toggle = (i: number) => {
		if (isOpen(i)) {
			setOpen(open.filter((n) => n !== i));
			if (studio.selected === i) studio.setSelected(null);
		} else setOpen([...open, i]);
	};
	const mismatch = studio.slots !== studio.placed.length;

	return (
		<div className="h-full overflow-y-auto">
			<div className="grid gap-3 p-3">
				<p className="text-xs text-muted-foreground">
					One for each {'<unicorn-slot>'} in your HTML, in the same order. Your HTML has{' '}
					{studio.slots} {studio.slots === 1 ? 'slot' : 'slots'}
					{mismatch ? `, but ${studio.placed.length} components are listed.` : '.'}
				</p>
				{studio.placed.map((item, i) => {
					const Icon = componentIcons[item.name];
					const problem = studio.problems.find((p) => p.component === i);
					return (
						<section
							key={i}
							aria-label={`Slot ${i + 1}: ${catalogEntry(item.name).title}`}
							className={cn(
								'overflow-hidden rounded-xl border',
								problem?.level === 'blocking' && 'border-destructive'
							)}
						>
							<div className="flex items-center gap-2 bg-muted/40 p-2 ps-3">
								<span className="text-xs text-muted-foreground tabular-nums">Slot {i + 1}</span>
								<Icon className="size-4" />
								<button
									type="button"
									aria-expanded={isOpen(i)}
									onClick={() => toggle(i)}
									className="flex flex-1 items-center gap-2 text-start text-sm font-medium"
								>
									{catalogEntry(item.name).title}
									<span className="font-mono text-[11px] font-normal text-muted-foreground">
										{item.version}
									</span>
									{problem ? (
										problem.level === 'blocking' ? (
											<OctagonXIcon className="size-4 text-destructive" />
										) : (
											<TriangleAlertIcon className="size-4 text-amber-600" />
										)
									) : null}
									<ChevronDownIcon
										className={cn(
											'ms-auto size-4 text-muted-foreground motion-safe:transition-transform',
											isOpen(i) && 'rotate-180'
										)}
									/>
								</button>
								<Sheet>
									<SheetTrigger render={<Button variant="ghost" size="xs" />}>
										For designers
									</SheetTrigger>
									<SheetContent>
										<SheetHeader>
											<SheetTitle>{catalogEntry(item.name).title}: for designers</SheetTitle>
											<SheetDescription>
												How to style it, what it reports, and what to put in the static version.
											</SheetDescription>
										</SheetHeader>
										<div className="overflow-y-auto px-4 pb-4">
											<ForDesigners name={item.name} />
										</div>
									</SheetContent>
								</Sheet>
								<Button
									variant="ghost"
									size="icon-xs"
									aria-label={`Remove slot ${i + 1}`}
									onClick={() => studio.remove(i)}
								>
									<Trash2Icon />
								</Button>
							</div>
							{problem?.level === 'warning' ? (
								<p className="border-t bg-amber-50 px-3 py-2 text-xs dark:bg-amber-950/30">
									<span className="font-medium">{problem.title}.</span> {problem.detail}
								</p>
							) : null}
							{isOpen(i) ? (
								<div className="border-t p-3">
									<PropsForm studio={studio} index={i} />
								</div>
							) : null}
						</section>
					);
				})}
				<DropdownMenu>
					<DropdownMenuTrigger render={<Button variant="outline" className="w-full" />}>
						<PlusIcon />
						Add a component
					</DropdownMenuTrigger>
					<DropdownMenuContent className="w-80">
						<DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
							Adds a slot before your button and the component here
						</DropdownMenuLabel>
						{catalog.map((c) => {
							const Icon = componentIcons[c.name];
							return (
								<DropdownMenuItem key={c.name} onClick={() => studio.insert(c.name)}>
									<Icon />
									<span className="grid">
										<span>
											{c.title}{' '}
											<span className="font-mono text-[11px] text-muted-foreground">
												{c.version}
											</span>
										</span>
										<span className="text-xs text-muted-foreground">{c.summary}</span>
									</span>
								</DropdownMenuItem>
							);
						})}
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
		</div>
	);
}

function StaticTab({ studio }: { studio: Studio }) {
	if (studio.fallback.trim() === '')
		return (
			<div className="grid h-full place-items-center p-6 text-center">
				<div className="flex max-w-xs flex-col items-center gap-3">
					<p className="text-sm font-medium">No static version yet</p>
					<p className="text-sm text-muted-foreground">
						Required before publishing. It’s ordinary HTML that uses the same CSS, with no slots.
					</p>
					<Button
						size="sm"
						onClick={() =>
							studio.setFallback(
								studio.html.replaceAll(
									'<unicorn-slot></unicorn-slot>',
									'<!-- write this component as text -->'
								)
							)
						}
					>
						Copy the HTML without its slots
					</Button>
				</div>
			</div>
		);
	return (
		<CodeEditor
			value={studio.fallback}
			onChange={studio.setFallback}
			language="html"
			label="Static version HTML"
		/>
	);
}

function PreviewCard({ studio, onGo }: { studio: Studio; onGo: (file: File) => void }) {
	const show: Show =
		studio.preview === 'static' ? 'static' : studio.reducedMotion ? 'reduced' : 'interactive';
	const [strip, setStrip] = useState<'problems' | 'runtime'>('problems');
	const [stripOpen, setStripOpen] = useState(true);
	const errors = studio.problems.filter((p) => p.level === 'blocking').length;
	const warnings = studio.problems.length - errors;

	return (
		<div className="flex h-full flex-col gap-2 p-2 ps-1">
			<div className="flex justify-center">
				<ToggleGroup
					size="sm"
					variant="outline"
					spacing={0}
					value={[show]}
					onValueChange={(next) => {
						const value = next[0] as Show | undefined;
						if (!value) return;
						studio.setPreview(value === 'static' ? 'static' : 'interactive');
						studio.setReducedMotion(value === 'reduced');
					}}
					aria-label="Show"
					className="rounded-full bg-background"
				>
					<ToggleGroupItem value="interactive" className="rounded-s-full ps-3">
						Interactive
					</ToggleGroupItem>
					<ToggleGroupItem value="reduced">Reduced motion</ToggleGroupItem>
					<ToggleGroupItem value="static" className="rounded-e-full pe-3">
						Static
					</ToggleGroupItem>
				</ToggleGroup>
			</div>
			<div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-background shadow-sm">
				<div className="min-h-0 flex-1 overflow-y-auto">
					<div className="mx-auto max-w-[600px]">
						<Preview studio={studio} />
					</div>
				</div>
				<div className="border-t">
					<div className="flex h-9 items-center gap-1 px-2">
						<Tabs value={strip} onValueChange={(v) => setStrip(v as 'problems' | 'runtime')}>
							<TabsList variant="line" className="h-8">
								<TabsTrigger value="problems" onClick={() => setStripOpen(true)}>
									Problems
									{errors ? (
										<span className="flex items-center gap-0.5 text-destructive tabular-nums">
											<OctagonXIcon className="size-3" />
											{errors}
										</span>
									) : null}
									{warnings ? (
										<span className="flex items-center gap-0.5 text-amber-600 tabular-nums">
											<TriangleAlertIcon className="size-3" />
											{warnings}
										</span>
									) : null}
								</TabsTrigger>
								<TabsTrigger value="runtime" onClick={() => setStripOpen(true)}>
									Runtime
								</TabsTrigger>
							</TabsList>
						</Tabs>
						<Button
							variant="ghost"
							size="icon-xs"
							className="ms-auto"
							aria-label={stripOpen ? 'Hide the strip' : 'Show the strip'}
							aria-expanded={stripOpen}
							onClick={() => setStripOpen(!stripOpen)}
						>
							{stripOpen ? <ChevronDownIcon /> : <ChevronUpIcon />}
						</Button>
					</div>
					{stripOpen ? (
						<div className="max-h-48 overflow-y-auto border-t px-3 py-2.5">
							{strip === 'problems' ? (
								<ProblemList
									problems={studio.problems}
									onGo={(p) => {
										if (p.component === undefined) onGo('static');
										else {
											studio.setSelected(p.component);
											onGo('components');
										}
									}}
								/>
							) : (
								<RuntimeLog studio={studio} />
							)}
						</div>
					) : null}
				</div>
			</div>
		</div>
	);
}

/** What the runtime did in the preview, line by line, as it reports it. */
function RuntimeLog({ studio }: { studio: Studio }) {
	const { runtime } = studio;
	const lines: { tone: 'ok' | 'bad' | 'warn' | 'plain'; text: string }[] = [
		{ tone: 'plain', text: `Frame loaded from the frames origin, script allowed by its hash` },
		...(runtime.state === 'mounted'
			? [
					{
						tone: 'ok' as const,
						text: `Manifest checked: ${studio.placed.length} components, ${studio.slots} slots`
					},
					...studio.placed.map((item, i) => ({
						tone: 'ok' as const,
						text: `${item.name}@${item.version} mounted in slot ${i + 1}`
					})),
					{
						tone: 'plain' as const,
						text: studio.reducedMotion ? 'prefers-reduced-motion: reduce' : 'Motion as normal'
					}
				]
			: runtime.state === 'refused'
				? [
						{ tone: 'bad' as const, text: `Manifest refused: ${runtime.reason}` },
						{ tone: 'plain' as const, text: 'Nothing mounted; every slot stays empty' }
					]
				: [{ tone: 'warn' as const, text: runtime.reason }])
	];
	return (
		<ol className="grid gap-1 font-mono text-xs">
			{lines.map((line, i) => (
				<li
					key={i}
					className={cn(
						line.tone === 'ok' && 'text-emerald-700 dark:text-emerald-400',
						line.tone === 'bad' && 'text-destructive',
						line.tone === 'warn' && 'text-amber-700 dark:text-amber-400',
						line.tone === 'plain' && 'text-muted-foreground'
					)}
				>
					{line.text}
				</li>
			))}
		</ol>
	);
}
