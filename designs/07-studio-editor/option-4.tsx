'use client';

// 07 Studio editor · Option 4: Clean canvas
//
// Made after the product owner picked out the Lovable screen below as the layout to follow and
// said the first three options had too much on the page.
//
// Mobbin references (researched through the Mobbin MCP):
// - Lovable — https://mobbin.com/screens/ffab5d4d-65c1-420f-befc-05fd2e9bb2de
//   Taken: one slim bar and nothing else as chrome; a pill of view toggles in the middle with a
//   wide rounded field beside it; the preview as a large rounded canvas; and a Publish panel
//   that holds the fields and a one-line scan result with a count, with two buttons under it.
// - Bolt.new — https://mobbin.com/screens/c69383d1-1eab-438b-b9aa-a36dff219c28
//   Taken: Code and Preview as toggles rather than permanent, separately-titled panes.
//
// What is on screen by default: the name, two view toggles, one width control, the save state,
// Publish, the code and the preview. Everything else is one click away:
// - subject, preheader and checks: the Publish panel
// - rename, Tailwind, duplicate: the menu on the name
// - revisions: the history button
import {
	ChevronDownIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	CodeXmlIcon,
	EyeIcon,
	HistoryIcon,
	MaximizeIcon,
	PanelRightIcon,
	RulerIcon,
	SmartphoneIcon,
	TabletIcon,
	type LucideIcon
} from 'lucide-react';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger
} from '@/components/ui/sheet';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import { Checks } from './parts/checks';
import { CodePanel } from './parts/code-panel';
import { ConflictBanner } from './parts/conflict-banner';
import {
	isSaveState,
	isWidthPreset,
	saveStates,
	useEditor,
	widthPresets,
	type Editor,
	type WidthPreset
} from './parts/editor-state';
import { History } from './parts/history';
import { SaveStatus } from './parts/save-status';

const presetIcons: Record<WidthPreset, LucideIcon> = {
	pane: PanelRightIcon,
	immersive: MaximizeIcon,
	tablet: TabletIcon,
	mobile: SmartphoneIcon,
	custom: RulerIcon
};

// The promotion is the one thing on the page with colour; it gets the room and the frame.
function Canvas({ editor }: { editor: Editor }) {
	return (
		<div className="flex h-full justify-center overflow-x-auto p-2 ps-1">
			<div
				className="h-full max-w-none shrink-0 overflow-hidden rounded-2xl border bg-background shadow-sm"
				style={{ width: editor.width ? `${editor.width}px` : '100%' }}
			>
				<PromotionFrame promotion={editor.promotion} title={`Live preview of ${editor.name}`} />
			</div>
		</div>
	);
}

function CodeCard({ editor, className }: { editor: Editor; className?: string }) {
	return (
		<div className={cn('h-full p-2', className)}>
			<div className="h-full overflow-hidden rounded-2xl border bg-background">
				<CodePanel editor={editor} />
			</div>
		</div>
	);
}

export default function CleanCanvas() {
	const editor = useEditor();

	// Code and Preview are independent toggles; at least one stays on.
	const [views, setViews] = useState<string[]>(['code', 'preview']);
	const showCode = views.includes('code');
	const showPreview = views.includes('preview');

	const [publishOpen, setPublishOpen] = useState(false);
	const [checksOpen, setChecksOpen] = useState(false);

	const preset = widthPresets.find((p) => p.value === editor.preset) ?? widthPresets[0];
	const PresetIcon = presetIcons[editor.preset];
	const { blocking, warning } = editor.count;
	const checksLabel = blocking
		? `${blocking} to fix`
		: warning
			? `${warning} ${warning === 1 ? 'warning' : 'warnings'}`
			: 'All passed';

	return (
		<div className="flex h-svh flex-col bg-muted/60">
			<header className="grid h-14 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-3 max-sm:gap-1.5 max-sm:px-2">
				{/* Left: where you are, and the two rarely-needed tools */}
				<div className="flex min-w-0 items-center gap-1">
					<Button variant="ghost" size="icon-sm" aria-label="Back to promotions">
						<ChevronLeftIcon />
					</Button>
					<DropdownMenu>
						<DropdownMenuTrigger
							render={<Button variant="ghost" size="sm" className="min-w-0 shrink font-medium" />}
						>
							<span className="truncate">{editor.name}</span>
							<ChevronDownIcon className="text-muted-foreground" />
						</DropdownMenuTrigger>
						<DropdownMenuContent align="start" className="w-60">
							<DropdownMenuItem>Rename</DropdownMenuItem>
							<DropdownMenuItem>Duplicate</DropdownMenuItem>
							<DropdownMenuCheckboxItem
								checked={editor.tailwind}
								onCheckedChange={(checked) => editor.setTailwind(checked)}
							>
								Use Tailwind CSS
							</DropdownMenuCheckboxItem>
							<DropdownMenuSeparator />
							{/* Design-review control: forces each save state so it can be seen. Not in the app. */}
							<DropdownMenuGroup>
								<DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
									Design review: show a save state
								</DropdownMenuLabel>
								<DropdownMenuRadioGroup
									value={editor.save}
									onValueChange={(value) => isSaveState(value) && editor.setSave(value)}
								>
									{saveStates.map((state) => (
										<DropdownMenuRadioItem key={state.value} value={state.value}>
											{state.label}
										</DropdownMenuRadioItem>
									))}
								</DropdownMenuRadioGroup>
							</DropdownMenuGroup>
						</DropdownMenuContent>
					</DropdownMenu>

					<Sheet>
						<SheetTrigger
							render={<Button variant="ghost" size="icon-sm" aria-label="Revision history" />}
						>
							<HistoryIcon />
						</SheetTrigger>
						<SheetContent side="left">
							<SheetHeader>
								<SheetTitle>Revision history</SheetTitle>
								<SheetDescription>Every save is kept. Restore any of them.</SheetDescription>
							</SheetHeader>
							<div className="px-4">
								<History editor={editor} />
							</div>
						</SheetContent>
					</Sheet>
				</div>

				{/* Middle: what you are looking at, and how wide */}
				<div className="flex items-center gap-2">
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

					<DropdownMenu>
						<DropdownMenuTrigger
							render={
								<Button
									variant="outline"
									size="sm"
									className="w-56 justify-start rounded-full bg-background font-normal max-lg:w-auto"
									aria-label={`Preview width: ${preset.label}`}
								/>
							}
						>
							<PresetIcon className="text-muted-foreground" />
							{preset.label}
							<span className="ms-auto text-muted-foreground tabular-nums max-lg:hidden">
								{editor.width ? `${editor.width} px` : 'Full width'}
							</span>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="center" className="w-56">
							<DropdownMenuRadioGroup
								value={editor.preset}
								onValueChange={(value) => isWidthPreset(value) && editor.setPreset(value)}
							>
								{widthPresets.map((option) => (
									<DropdownMenuRadioItem key={option.value} value={option.value}>
										{option.label}
										<span className="ms-auto text-xs text-muted-foreground tabular-nums">
											{option.value === 'custom'
												? `${editor.customWidth} px`
												: option.width
													? `${option.width} px`
													: 'Full'}
										</span>
									</DropdownMenuRadioItem>
								))}
							</DropdownMenuRadioGroup>
							{editor.preset === 'custom' ? (
								<>
									<DropdownMenuSeparator />
									<div className="flex items-center gap-2 p-2">
										<Label htmlFor="custom-width" className="text-xs font-normal">
											Width
										</Label>
										<Input
											id="custom-width"
											type="number"
											min={240}
											max={1600}
											className="h-8"
											value={editor.customWidth}
											onChange={(event) => editor.setCustomWidth(Number(event.target.value))}
										/>
										<span className="text-xs text-muted-foreground">px</span>
									</div>
								</>
							) : null}
						</DropdownMenuContent>
					</DropdownMenu>
				</div>

				{/* Right: is it safe, and the next step */}
				<div className="flex items-center justify-end gap-3">
					<span className="max-sm:hidden">
						<SaveStatus editor={editor} />
					</span>
					<Popover open={publishOpen} onOpenChange={setPublishOpen}>
						<PopoverTrigger render={<Button size="sm" />}>Publish</PopoverTrigger>
						<PopoverContent
							align="end"
							sideOffset={8}
							className="w-96 max-w-[calc(100vw-1rem)] p-0"
						>
							<div className="grid gap-4 p-4">
								<h2 className="text-base font-semibold">Publish this promotion</h2>
								<div className="grid gap-1.5">
									<Label htmlFor="subject">Subject</Label>
									<Input
										id="subject"
										value={editor.subject}
										onChange={(event) => editor.setSubject(event.target.value)}
									/>
								</div>
								<div className="grid gap-1.5">
									<Label htmlFor="preheader">Preheader</Label>
									<Input
										id="preheader"
										placeholder="One line shown beside the subject"
										value={editor.preheader}
										onChange={(event) => editor.setPreheader(event.target.value)}
									/>
								</div>
							</div>

							<div className="border-t">
								<button
									type="button"
									className="flex w-full items-center gap-2 px-4 py-3 text-start text-sm font-medium hover:bg-accent/60"
									aria-expanded={checksOpen}
									onClick={() => setChecksOpen(!checksOpen)}
								>
									Checks
									<Badge variant={blocking ? 'destructive' : 'secondary'} className="ms-auto">
										{checksLabel}
									</Badge>
									<ChevronRightIcon
										className={cn(
											'size-4 text-muted-foreground motion-safe:transition-transform rtl:rotate-180',
											checksOpen && 'rotate-90 rtl:rotate-90'
										)}
									/>
								</button>
								{checksOpen ? (
									<div className="max-h-64 overflow-y-auto border-t px-4 py-3">
										<Checks editor={editor} />
									</div>
								) : null}
							</div>

							<div className="grid grid-cols-2 gap-2 border-t p-4">
								<Button variant="secondary" onClick={() => setChecksOpen(true)}>
									Review checks
								</Button>
								<Button disabled={!editor.canPublish}>Continue</Button>
							</div>
						</PopoverContent>
					</Popover>
				</div>
			</header>

			<ConflictBanner editor={editor} />

			<main className="min-h-0 flex-1">
				{showCode && showPreview ? (
					<ResizablePanelGroup orientation="horizontal">
						<ResizablePanel defaultSize="40" minSize="25">
							<CodeCard editor={editor} className="pe-1" />
						</ResizablePanel>
						<ResizableHandle aria-label="Resize panels" className="bg-transparent" />
						<ResizablePanel defaultSize="60" minSize="25">
							<Canvas editor={editor} />
						</ResizablePanel>
					</ResizablePanelGroup>
				) : showCode ? (
					<CodeCard editor={editor} />
				) : (
					<Canvas editor={editor} />
				)}
			</main>
		</div>
	);
}
