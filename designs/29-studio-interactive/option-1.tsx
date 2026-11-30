'use client';

// 29 Interactive studio · Option 1: A components panel
//
// The clean canvas editor (07, option 4) with one panel added down the right: the components in
// this promotion, in slot order, and Insert to add one from the registry. Choosing one turns the
// panel into its props, with its styling notes for designers beside them. The preview switches
// between the interactive and static versions above the canvas, and problems sit at the top of
// the panel, each going to its field.
//
// Mobbin references (researched through the Mobbin MCP):
// - Klaviyo — https://mobbin.com/screens/9d94329c-ddd3-4cd8-bf4c-830fb142a69b
//   Taken: a panel of blocks to add beside the email, each a tile with an icon and a name.
// - Subframe — https://mobbin.com/screens/39e3a288-f9b4-4eb2-9136-8ded8eb1cfb4
//   Taken: a selected component's properties down the right, one field per prop, by its name.
// - Copy.ai — https://mobbin.com/screens/fb185c31-5e75-4d03-ad8a-021c8a8b10d3
//   Taken: the problems found in a step as a red box at the top of its panel, one line each.
import {
	ChevronLeftIcon,
	CodeXmlIcon,
	EyeIcon,
	OctagonXIcon,
	PlusIcon,
	SnailIcon,
	Trash2Icon,
	TriangleAlertIcon
} from 'lucide-react';
import { useState } from 'react';
import { CodeEditor } from '@/components/code-editor';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Toggle } from '@/components/ui/toggle';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import {
	ComponentList,
	EditorBar,
	ForDesigners,
	ProblemList,
	componentIcons
} from './parts/panels';
import { Preview, RuntimeLine } from './parts/preview';
import { PropsForm } from './parts/props-form';
import { catalogEntry, scenes, useStudio, type PreviewMode, type Studio } from './parts/state';

type File = 'html' | 'css' | 'static';

export default function AComponentsPanel() {
	return <ComponentsPanelEditor />;
}

/**
 * The option's editor. `editInPreview` adds option 3's outlines to the preview: clicking a
 * component there opens it in the panel (the owner's pick, `chosen.tsx`).
 */
export function ComponentsPanelEditor({ editInPreview }: { editInPreview?: boolean }) {
	const studio = useStudio();
	const [views, setViews] = useState<string[]>(['code', 'preview']);
	const [file, setFile] = useState<File>('html');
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
						</>
					}
				/>
				<main className="flex min-h-0 flex-1">
					<div className="min-w-0 flex-1">
						{showCode && showPreview ? (
							<ResizablePanelGroup orientation="horizontal">
								<ResizablePanel defaultSize="42" minSize="25">
									<Code studio={studio} file={file} setFile={setFile} />
								</ResizablePanel>
								<ResizableHandle aria-label="Resize panels" className="bg-transparent" />
								<ResizablePanel defaultSize="58" minSize="25">
									<Canvas studio={studio} editInPreview={editInPreview} />
								</ResizablePanel>
							</ResizablePanelGroup>
						) : showCode ? (
							<Code studio={studio} file={file} setFile={setFile} />
						) : (
							<Canvas studio={studio} editInPreview={editInPreview} />
						)}
					</div>
					<Inspector studio={studio} onFallback={() => setFile('static')} />
				</main>
			</div>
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
				<div className="flex h-10 shrink-0 items-center gap-2 border-b px-2">
					<Tabs
						value={file}
						onValueChange={(v) => (v === 'html' || v === 'css' || v === 'static') && setFile(v)}
					>
						<TabsList aria-label="File" className="h-8">
							<TabsTrigger value="html">HTML</TabsTrigger>
							<TabsTrigger value="css">CSS</TabsTrigger>
							<TabsTrigger value="static">
								Static version
								{studio.fallback.trim() === '' ? (
									<span aria-label="required" className="size-1.5 rounded-full bg-destructive" />
								) : null}
							</TabsTrigger>
						</TabsList>
					</Tabs>
					<span className="ms-auto text-xs text-muted-foreground tabular-nums">
						{studio.slots} {studio.slots === 1 ? 'slot' : 'slots'}
					</span>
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
					) : studio.fallback.trim() === '' ? (
						<div className="grid h-full place-items-center p-6 text-center">
							<div className="flex max-w-xs flex-col items-center gap-3">
								<p className="text-sm font-medium">Write the static version</p>
								<p className="text-sm text-muted-foreground">
									What readers see without script. Start from your HTML with each slot replaced by
									its component’s static text, then edit it.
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
									Start from the interactive HTML
								</Button>
							</div>
						</div>
					) : (
						<CodeEditor
							value={studio.fallback}
							onChange={studio.setFallback}
							language="html"
							label="Static version HTML"
						/>
					)}
				</div>
			</div>
		</div>
	);
}

function Canvas({ studio, editInPreview }: { studio: Studio; editInPreview?: boolean }) {
	return (
		<div className="flex h-full flex-col gap-2 p-2 ps-1">
			<div className="flex items-center justify-center gap-2">
				<ToggleGroup
					size="sm"
					variant="outline"
					spacing={0}
					value={[studio.preview]}
					onValueChange={(next) => next[0] && studio.setPreview(next[0] as PreviewMode)}
					aria-label="Version"
					className="rounded-full bg-background"
				>
					<ToggleGroupItem value="interactive" className="rounded-s-full ps-3">
						Interactive
					</ToggleGroupItem>
					<ToggleGroupItem value="static" className="rounded-e-full pe-3">
						Static
					</ToggleGroupItem>
				</ToggleGroup>
				<Toggle
					size="sm"
					variant="outline"
					className="rounded-full bg-background"
					pressed={studio.reducedMotion}
					onPressedChange={studio.setReducedMotion}
					disabled={studio.preview === 'static'}
				>
					<SnailIcon />
					Reduced motion
				</Toggle>
				{editInPreview && studio.preview === 'interactive' ? (
					<p className="rounded-full bg-sky-100 px-3 py-1 text-xs text-sky-900 max-xl:hidden dark:bg-sky-950 dark:text-sky-100">
						Click a component to edit it
					</p>
				) : null}
			</div>
			<div className="min-h-0 flex-1 overflow-y-auto rounded-2xl border bg-background shadow-sm">
				<div className="mx-auto max-w-[600px]">
					<Preview
						studio={studio}
						outline={editInPreview && studio.preview === 'interactive'}
						onSelect={studio.setSelected}
					/>
				</div>
			</div>
			<RuntimeLine studio={studio} className="justify-center" />
		</div>
	);
}

function Inspector({ studio, onFallback }: { studio: Studio; onFallback: () => void }) {
	const [tab, setTab] = useState('props');
	const selected = studio.selected === null ? undefined : studio.placed[studio.selected];
	const blocking = studio.problems.filter((p) => p.level === 'blocking');
	const warnings = studio.problems.filter((p) => p.level === 'warning');

	return (
		<aside
			aria-label="Components"
			className="m-2 ms-1 flex w-80 shrink-0 flex-col overflow-hidden rounded-2xl border bg-background max-lg:hidden"
		>
			{studio.problems.length ? (
				<div
					className={cn(
						'm-3 mb-0 grid gap-2 rounded-lg border p-3',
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
							: `${warnings.length} ${warnings.length === 1 ? 'warning' : 'warnings'}`}
					</p>
					<ProblemList
						problems={studio.problems}
						onGo={(p) => {
							if (p.component === undefined) onFallback();
							else {
								studio.setSelected(p.component);
								setTab('props');
							}
						}}
					/>
				</div>
			) : null}

			{selected && studio.selected !== null ? (
				<>
					<div className="flex items-center gap-1 border-b p-2">
						<Button variant="ghost" size="sm" onClick={() => studio.setSelected(null)}>
							<ChevronLeftIcon />
							All components
						</Button>
						<Button
							variant="ghost"
							size="icon-sm"
							className="ms-auto"
							aria-label={`Remove ${catalogEntry(selected.name).title}`}
							onClick={() => studio.remove(studio.selected!)}
						>
							<Trash2Icon />
						</Button>
					</div>
					<div className="flex items-baseline gap-2 px-4 pt-3">
						<h2 className="text-sm font-semibold">
							{studio.selected + 1} · {catalogEntry(selected.name).title}
						</h2>
						<span className="font-mono text-[11px] text-muted-foreground">
							{selected.name}@{selected.version}
						</span>
					</div>
					<Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="min-h-0 flex-1">
						<TabsList className="mx-4 mt-2 w-[calc(100%-2rem)]">
							<TabsTrigger value="props">Props</TabsTrigger>
							<TabsTrigger value="designers">For designers</TabsTrigger>
						</TabsList>
						<ScrollArea className="min-h-0 flex-1">
							<TabsContent value="props" className="p-4">
								<PropsForm studio={studio} index={studio.selected} />
							</TabsContent>
							<TabsContent value="designers" className="p-4">
								<ForDesigners name={selected.name} />
							</TabsContent>
						</ScrollArea>
					</Tabs>
				</>
			) : (
				<ScrollArea className="min-h-0 flex-1">
					<div className="grid gap-4 p-4">
						<div className="flex items-center">
							<h2 className="text-sm font-semibold">In this promotion</h2>
							<Popover>
								<PopoverTrigger render={<Button size="sm" variant="outline" className="ms-auto" />}>
									<PlusIcon />
									Insert
								</PopoverTrigger>
								<PopoverContent align="end" className="w-96">
									<p className="mb-3 text-xs text-muted-foreground">
										Adds a slot at the cursor in your HTML and the component in the same place in
										this list.
									</p>
									<ComponentList onInsert={studio.insert} />
								</PopoverContent>
							</Popover>
						</div>
						<ol className="grid gap-1.5">
							{studio.placed.map((item, i) => {
								const Icon = componentIcons[item.name];
								const problem = studio.problems.find((p) => p.component === i);
								return (
									<li key={i}>
										<button
											type="button"
											onClick={() => studio.setSelected(i)}
											className="flex w-full items-center gap-3 rounded-lg border p-2.5 text-start hover:bg-accent/60"
										>
											<span className="w-4 text-center text-xs text-muted-foreground tabular-nums">
												{i + 1}
											</span>
											<Icon className="size-4" />
											<span className="flex-1 text-sm font-medium">
												{catalogEntry(item.name).title}
											</span>
											{problem ? (
												problem.level === 'blocking' ? (
													<OctagonXIcon
														aria-label="Has a problem"
														className="size-4 text-destructive"
													/>
												) : (
													<TriangleAlertIcon
														aria-label="Has a warning"
														className="size-4 text-amber-600"
													/>
												)
											) : null}
										</button>
									</li>
								);
							})}
						</ol>
						<p className="text-xs text-muted-foreground">
							Numbered in slot order: component 1 fills the first {'<unicorn-slot>'} in your HTML.
						</p>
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
