'use client';

// 29 Interactive studio · Option 3: Edit it in the preview
//
// The preview leads. Each component in it has an outline and its name on hover; clicking one
// opens a card of its props over the canvas, with its notes for designers a tab away. Compare
// puts the static version beside the interactive one, so the designer sees both as readers will.
// Problems run along the bottom of the canvas one at a time, and Insert opens a palette.
//
// Mobbin references (researched through the Mobbin MCP):
// - MagicPath — https://mobbin.com/screens/a2a58a42-bc0d-4ad2-9832-e3510ffbbc62
//   Taken: a "visual edit mode" over the preview, the chosen element outlined with its name, and
//   its settings in a card beside it.
// - Framer — https://mobbin.com/screens/582f59ab-0756-4e52-8fb1-34e79292d8f3
//   Taken: the component's name in a small tab on its outline, in the canvas itself.
// - v0 — https://mobbin.com/screens/a745917c-fd1e-4499-be25-c4d8063802b9
//   Taken: an error bar along the bottom of the preview, "1 of 2" with arrows between problems.
import {
	ChevronLeftIcon,
	ChevronRightIcon,
	CodeXmlIcon,
	ColumnsIcon,
	EyeIcon,
	OctagonXIcon,
	PlusIcon,
	SnailIcon,
	Trash2Icon,
	TriangleAlertIcon,
	XIcon
} from 'lucide-react';
import { useState } from 'react';
import { CodeEditor } from '@/components/code-editor';
import { Button } from '@/components/ui/button';
import {
	Command,
	CommandDialog,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList
} from '@/components/ui/command';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Toggle } from '@/components/ui/toggle';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { EditorBar, ForDesigners, componentIcons } from './parts/panels';
import { Preview, RuntimeLine } from './parts/preview';
import { PropsForm } from './parts/props-form';
import { catalog, catalogEntry, scenes, useStudio, type Studio } from './parts/state';

type File = 'html' | 'css' | 'static';

export default function EditItInThePreview() {
	const studio = useStudio();
	const [views, setViews] = useState<string[]>(['preview']);
	const [file, setFile] = useState<File>('html');
	const [compare, setCompare] = useState(false);
	const [palette, setPalette] = useState(false);
	const showCode = views.includes('code');
	const showPreview = views.includes('preview');

	return (
		<>
			<Controls value={studio.scene} onChange={studio.setScene} views={scenes} />
			<div className="flex h-svh flex-col bg-muted/60">
				<EditorBar
					studio={studio}
					middle={
						<>
							<ToggleGroup
								multiple
								size="sm"
								variant="outline"
								spacing={0}
								value={views}
								onValueChange={(next) => next.length && setViews(next)}
								aria-label="Show"
								className="rounded-full bg-background"
							>
								<ToggleGroupItem value="code" className="rounded-s-full ps-3">
									<CodeXmlIcon />
									<span className="max-md:sr-only">Code</span>
								</ToggleGroupItem>
								<ToggleGroupItem value="preview" className="rounded-e-full pe-3">
									<EyeIcon />
									<span className="max-md:sr-only">Preview</span>
								</ToggleGroupItem>
							</ToggleGroup>
							<Button
								variant="outline"
								size="sm"
								className="rounded-full bg-background"
								onClick={() => setPalette(true)}
							>
								<PlusIcon />
								Insert
							</Button>
						</>
					}
				/>
				<main className="min-h-0 flex-1">
					{showCode && showPreview ? (
						<ResizablePanelGroup orientation="horizontal">
							<ResizablePanel defaultSize="38" minSize="25">
								<Code studio={studio} file={file} setFile={setFile} />
							</ResizablePanel>
							<ResizableHandle aria-label="Resize panels" className="bg-transparent" />
							<ResizablePanel defaultSize="62" minSize="30">
								<Canvas
									studio={studio}
									compare={compare}
									setCompare={setCompare}
									onStatic={() => {
										setViews(['code', 'preview']);
										setFile('static');
									}}
								/>
							</ResizablePanel>
						</ResizablePanelGroup>
					) : showCode ? (
						<Code studio={studio} file={file} setFile={setFile} />
					) : (
						<Canvas
							studio={studio}
							compare={compare}
							setCompare={setCompare}
							onStatic={() => {
								setViews(['code', 'preview']);
								setFile('static');
							}}
						/>
					)}
				</main>
			</div>
			<CommandDialog
				open={palette}
				onOpenChange={setPalette}
				title="Insert a component"
				description="Adds a slot at the cursor in your HTML"
			>
				<Command>
					<CommandInput placeholder="Find a component…" />
					<CommandList>
						<CommandGroup heading="Approved components">
							{catalog.map((c) => {
								const Icon = componentIcons[c.name];
								return (
									<CommandItem
										key={c.name}
										onSelect={() => {
											studio.insert(c.name);
											setPalette(false);
										}}
									>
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
									</CommandItem>
								);
							})}
						</CommandGroup>
					</CommandList>
				</Command>
			</CommandDialog>
		</>
	);
}

function Code({
	studio,
	file,
	setFile
}: {
	studio: Studio;
	file: File;
	setFile: (file: File) => void;
}) {
	return (
		<div className="h-full p-2 pe-1">
			<div className="flex h-full flex-col overflow-hidden rounded-2xl border bg-background">
				<div className="flex h-10 shrink-0 items-center border-b px-2">
					<Tabs value={file} onValueChange={(v) => setFile(v as File)}>
						<TabsList aria-label="File" className="h-8">
							<TabsTrigger value="html">HTML</TabsTrigger>
							<TabsTrigger value="css">CSS</TabsTrigger>
							<TabsTrigger value="static">Static version</TabsTrigger>
						</TabsList>
					</Tabs>
				</div>
				<div className="min-h-0 flex-1">
					<CodeEditor
						key={file}
						value={file === 'html' ? studio.html : file === 'css' ? studio.css : studio.fallback}
						onChange={
							file === 'html' ? studio.setHtml : file === 'css' ? studio.setCss : studio.setFallback
						}
						language={file === 'css' ? 'css' : 'html'}
						label={
							file === 'html'
								? 'Interactive version HTML'
								: file === 'css'
									? 'CSS, shared by both versions'
									: 'Static version HTML'
						}
					/>
				</div>
			</div>
		</div>
	);
}

function Canvas({
	studio,
	compare,
	setCompare,
	onStatic
}: {
	studio: Studio;
	compare: boolean;
	setCompare: (on: boolean) => void;
	onStatic: () => void;
}) {
	const selected = studio.selected === null ? undefined : studio.placed[studio.selected];
	return (
		<div className="flex h-full flex-col gap-2 p-2 ps-1">
			<div className="flex items-center justify-center gap-2">
				<p className="rounded-full bg-sky-100 px-3 py-1 text-xs text-sky-900 dark:bg-sky-950 dark:text-sky-100">
					Click a component to edit it
				</p>
				<Toggle
					size="sm"
					variant="outline"
					className="rounded-full bg-background"
					pressed={compare}
					onPressedChange={setCompare}
				>
					<ColumnsIcon />
					Compare with static
				</Toggle>
				<Toggle
					size="sm"
					variant="outline"
					className="rounded-full bg-background"
					pressed={studio.reducedMotion}
					onPressedChange={studio.setReducedMotion}
				>
					<SnailIcon />
					Reduced motion
				</Toggle>
			</div>

			<div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-background shadow-sm">
				<div
					className={cn('grid min-h-0 flex-1 overflow-y-auto', compare && 'grid-cols-2 divide-x')}
				>
					<section aria-label="With script" className="min-w-0">
						{compare ? <Caption>With script</Caption> : null}
						<div className="mx-auto max-w-[600px] pt-6">
							<Preview studio={studio} mode="interactive" outline onSelect={studio.setSelected} />
						</div>
					</section>
					{compare ? (
						<section aria-label="Without script" className="min-w-0">
							<Caption>Without script</Caption>
							<div className="mx-auto max-w-[600px] pt-6">
								<Preview studio={studio} mode="static" label="Static version" />
							</div>
						</section>
					) : null}
				</div>

				{selected && studio.selected !== null ? (
					<PropsCard studio={studio} index={studio.selected} />
				) : null}

				<ProblemBar studio={studio} onStatic={onStatic} />
			</div>
			<RuntimeLine studio={{ ...studio, preview: 'interactive' }} className="justify-center" />
		</div>
	);
}

function Caption({ children }: { children: string }) {
	return (
		<p className="sticky top-0 z-10 border-b bg-background/95 px-4 py-2 text-xs font-medium text-muted-foreground backdrop-blur">
			{children}
		</p>
	);
}

/** The chosen component's props, in a card over the canvas's right edge. */
function PropsCard({ studio, index }: { studio: Studio; index: number }) {
	const item = studio.placed[index]!;
	const Icon = componentIcons[item.name];
	return (
		<section
			aria-label={`Component ${index + 1}: ${catalogEntry(item.name).title}`}
			className="absolute end-3 top-3 bottom-14 z-20 flex w-80 max-w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-xl border bg-background shadow-lg"
		>
			<div className="flex items-center gap-2 border-b p-2 ps-3">
				<Icon className="size-4" />
				<h2 className="text-sm font-semibold">{catalogEntry(item.name).title}</h2>
				<span className="font-mono text-[11px] text-muted-foreground">
					slot {index + 1} · {item.version}
				</span>
				<Button
					variant="ghost"
					size="icon-xs"
					className="ms-auto"
					aria-label="Remove this component"
					onClick={() => studio.remove(index)}
				>
					<Trash2Icon />
				</Button>
				<Button
					variant="ghost"
					size="icon-xs"
					aria-label="Close"
					onClick={() => studio.setSelected(null)}
				>
					<XIcon />
				</Button>
			</div>
			<Tabs defaultValue="props" className="min-h-0 flex-1 gap-0">
				<TabsList variant="line" className="mx-2 h-9">
					<TabsTrigger value="props">Props</TabsTrigger>
					<TabsTrigger value="designers">For designers</TabsTrigger>
				</TabsList>
				<TabsContent value="props" className="min-h-0 overflow-y-auto border-t p-3">
					<PropsForm studio={studio} index={index} />
				</TabsContent>
				<TabsContent value="designers" className="min-h-0 overflow-y-auto border-t p-3">
					<ForDesigners name={item.name} />
				</TabsContent>
			</Tabs>
		</section>
	);
}

/** The problems one at a time along the bottom of the canvas, with arrows between them. */
function ProblemBar({ studio, onStatic }: { studio: Studio; onStatic: () => void }) {
	const [at, setAt] = useState(0);
	const list = studio.problems;
	if (list.length === 0) return null;
	const index = Math.min(at, list.length - 1);
	const problem = list[index]!;
	const blocking = problem.level === 'blocking';
	return (
		<output
			className={cn(
				'flex items-center gap-2 border-t px-3 py-2 text-sm',
				blocking ? 'bg-destructive/5' : 'bg-amber-50 dark:bg-amber-950/30'
			)}
		>
			{blocking ? (
				<OctagonXIcon className="size-4 shrink-0 text-destructive" />
			) : (
				<TriangleAlertIcon className="size-4 shrink-0 text-amber-600" />
			)}
			<Button
				variant="ghost"
				size="icon-xs"
				aria-label="Previous problem"
				disabled={index === 0}
				onClick={() => setAt(index - 1)}
			>
				<ChevronLeftIcon />
			</Button>
			<span className="text-xs text-muted-foreground tabular-nums">
				{index + 1} of {list.length}
			</span>
			<Button
				variant="ghost"
				size="icon-xs"
				aria-label="Next problem"
				disabled={index === list.length - 1}
				onClick={() => setAt(index + 1)}
			>
				<ChevronRightIcon />
			</Button>
			<p className="min-w-0 flex-1 truncate">
				<span className="font-medium">{problem.title}.</span>{' '}
				<span className="text-muted-foreground">{problem.where}</span>
			</p>
			<Button
				variant="outline"
				size="xs"
				onClick={() =>
					problem.component === undefined ? onStatic() : studio.setSelected(problem.component)
				}
			>
				{problem.component === undefined ? 'Write it' : 'Show'}
			</Button>
		</output>
	);
}
