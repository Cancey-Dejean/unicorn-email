'use client';

// The studio editor, at `/studio/templates/[templateId]`: the code in a left sidebar, the preview in
// the middle under one slim bar, and the components in a right sidebar. The layout is shadcn's
// `sidebar-15` block, which the owner chose over design 07's two cards; either sidebar can be
// hidden, and the code's can be resized. Below `lg` the components open over the page, and a phone
// shows the code or the preview, one at a time.
//
// Issue 42 builds the bar's left and the save state, Code / Preview, and the code panel; issue
// 45 the width control and the debounced live preview; issue 43 Tailwind in the preview; issue
// 47 the Publish panel's checks, and 48 publishing from it, with a status line under the bar.
// Issue 77 adds interactive promotions (design 29): a badge, the components panel,
// the static version's tab, and Interactive / Static above the canvas, while the
// `interactivePromotions` flag is on.
import {
	ChevronLeftIcon,
	CodeXmlIcon,
	EyeIcon,
	FileXIcon,
	PanelLeftIcon,
	PanelRightIcon,
	SnailIcon
} from 'lucide-react';
import { useQuery } from 'convex/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StateMessage } from '@/components/inbox/states';
import { InteractivePromotionFrame } from '@/components/interactive-promotion-frame';
import { PromotionFrame } from '@/components/promotion-frame';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import { Sidebar, SidebarHeader, SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import { Toggle } from '@/components/ui/toggle';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { usesTailwind } from '@/convex/lib/tailwind';
import { useIsMobile, useMediaQuery } from '@/hooks/use-mobile';
import { defaultPreviewWidth, previewFrameWidth, type PreviewWidth } from '@/lib/preview-width';
import { seriesHref, studioHref } from '@/lib/studio';
import { CodePanel, type CodeControls } from './code-panel';
import { ConflictBanner } from './conflict-banner';
import { HistorySheet } from './history-sheet';
import { ImagesSheet } from './images-sheet';
import { ComponentsPanel } from './interactive/components-panel';
import { RuntimeLine } from './interactive/runtime-line';
import {
	useInteractivePreview,
	type InteractivePreviewState,
	type RuntimeStatus
} from './interactive/use-interactive-preview';
import { useComponents } from './interactive/use-components';
import { SnippetsSheet } from './snippets-sheet';
import { PublishStatusLine } from './publish-flow';
import { PublishPanel } from './publish-panel';
import { NameMenu } from './name-menu';
import { SaveStatus } from './save-status';
import { useLivePreview, type LivePreview } from './use-live-preview';
import { useTemplateEditor, type TemplateEditor } from './use-template-editor';
import { WidthMenu } from './width-menu';

export const templateUnavailable = {
	icon: FileXIcon,
	title: 'This template isn’t available',
	description: 'It may have been removed, or it belongs to a publisher you’re not a member of.'
};

/** The sidebar, the bar and a placeholder body, while the template loads. */
export function EditorSkeleton() {
	return (
		<div className="flex h-svh bg-muted/60" aria-busy="true">
			<div className="flex w-2/5 flex-col gap-3 border-e bg-sidebar p-3 max-md:hidden">
				<Skeleton className="h-8 w-48" />
				<Skeleton className="min-h-0 flex-1" />
			</div>
			<div className="flex min-w-0 flex-1 flex-col">
				<header className="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-3">
					<Skeleton className="size-7" />
					<Skeleton className="h-4 w-40" />
				</header>
				<div className="min-h-0 flex-1 p-3">
					<Skeleton className="size-full rounded-2xl" />
				</div>
			</div>
		</div>
	);
}

/**
 * Back to the studio. With edits still to save it saves them first; if they can't be saved it
 * asks before leaving them behind. A series' issue goes back to its series (issue 79).
 */
function BackButton({
	editor,
	templateId
}: {
	editor: TemplateEditor;
	templateId: Id<'templates'>;
}) {
	const series = useQuery(api.campaigns.forDraft, { templateId })?.series;
	const back = series ? seriesHref(series._id) : studioHref;
	const router = useRouter();
	const [asking, setAsking] = useState(false);
	return (
		<>
			<Link
				href={back}
				aria-label={series ? `Back to ${series.name}` : 'Back to the studio'}
				className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
				onNavigate={(event) => {
					if (editor.status.kind === 'saved') return;
					event.preventDefault();
					void editor.flush().then((outcome) => {
						if (outcome === 'saved') router.push(back);
						else setAsking(true);
					});
				}}
			>
				<ChevronLeftIcon />
			</Link>
			<Dialog open={asking} onOpenChange={setAsking}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Leave without saving?</DialogTitle>
						<DialogDescription>
							Your latest changes haven’t been saved. If you leave now, they’re lost; the last saved
							version stays as it is.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button
							variant="destructive"
							onClick={() => {
								setAsking(false);
								router.push(back);
							}}
						>
							Leave anyway
						</Button>
						<Button onClick={() => setAsking(false)}>Stay</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}

/** The canvas's border, both sides. */
const canvasBorder = 2;

/** The size of an element, kept up to date. Zero until it has been measured. */
function useSize() {
	const [size, setSize] = useState({ width: 0, height: 0 });
	const ref = useCallback((element: HTMLElement | null) => {
		if (!element) return;
		const observer = new ResizeObserver(([entry]) => {
			const { width, height } = entry.contentRect;
			setSize({ width, height });
		});
		observer.observe(element);
		return () => observer.disconnect();
	}, []);
	return [ref, size] as const;
}

// The promotion is the one thing on the page with colour; it gets the room and the frame. The
// frame is the reader's own `PromotionFrame`, at the width the bar's preset gives it. The width is
// the frame's own, inside the border. Without the room for it the whole canvas is scaled down, so
// the promotion still lays out at that width and only ever scrolls up and down.
/** Which version of an interactive draft the canvas shows. */
type Version = 'interactive' | 'static';

function Canvas({
	promotion,
	name,
	width,
	version,
	onVersion,
	live
}: {
	promotion: LivePreview['promotion'];
	name: string;
	width: number | null;
	/** Set for an interactive draft, with the switch between its two versions. */
	version?: Version;
	onVersion?: (version: Version) => void;
	/** The Interactive version's preview on the frames server (issue 77). */
	live?: {
		state: InteractivePreviewState;
		reducedMotion: boolean;
		onReducedMotion: (on: boolean) => void;
		onSelect: (slot: number) => void;
		onStatus: (status: RuntimeStatus) => void;
	};
}) {
	const [room, { width: roomWidth, height: roomHeight }] = useSize();
	if (!promotion) return null;
	const scale =
		width && roomWidth && roomWidth < width + canvasBorder ? roomWidth / (width + canvasBorder) : 1;
	const frame =
		version === 'interactive' && live?.state.kind === 'frame' && live.state.status !== 'silent'
			? live.state.url
			: null;
	return (
		<div className="flex h-full flex-col gap-2 p-3">
			{version && onVersion ? (
				<div className="flex flex-wrap items-center justify-center gap-2">
					<ToggleGroup
						size="sm"
						variant="outline"
						spacing={0}
						value={[version]}
						onValueChange={(next) =>
							(next[0] === 'interactive' || next[0] === 'static') && onVersion(next[0])
						}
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
					{live ? (
						<Toggle
							size="sm"
							variant="outline"
							className="rounded-full bg-background"
							pressed={live.reducedMotion}
							onPressedChange={live.onReducedMotion}
							disabled={version === 'static'}
						>
							<SnailIcon />
							Reduced motion
						</Toggle>
					) : null}
					{frame !== null ? (
						<p className="rounded-full bg-sky-100 px-3 py-1 text-xs text-sky-900 max-xl:hidden dark:bg-sky-950 dark:text-sky-100">
							Click a component to edit it
						</p>
					) : null}
				</div>
			) : null}
			<div ref={room} className="flex min-h-0 flex-1 justify-center-safe overflow-hidden">
				<div
					data-slot="preview-canvas"
					className="h-full max-w-none shrink-0 origin-top-left overflow-hidden rounded-2xl border bg-background shadow-sm rtl:origin-top-right"
					style={{
						width: width ? `${width + canvasBorder}px` : '100%',
						...(scale < 1 && { height: roomHeight / scale, transform: `scale(${scale})` })
					}}
				>
					{frame !== null && live ? (
						<div className="h-full overflow-y-auto">
							<InteractivePromotionFrame
								src={frame}
								title={`Interactive preview of ${name}`}
								reducedMotion={live.reducedMotion || undefined}
								onSelect={live.onSelect}
								onStatus={live.onStatus}
							/>
						</div>
					) : (
						<PromotionFrame
							promotion={promotion}
							title={version === 'static' ? `Static version of ${name}` : `Live preview of ${name}`}
						/>
					)}
				</div>
			</div>
			{version && live ? (
				<RuntimeLine version={version} state={live.state} reducedMotion={live.reducedMotion} />
			) : null}
		</div>
	);
}

export function TemplateEditorScreen({ templateId }: { templateId: string }) {
	const editor = useTemplateEditor(templateId);
	const [version, setVersion] = useState<Version>('interactive');
	// Missing from a deployment older than the editor, which then has none of this. With the flag
	// off the studio shows none of its interactive tools (issue 77); the draft keeps its parts.
	const interactiveOn = editor.template?.interactiveAvailable === true;
	const interactive = interactiveOn ? editor.draft?.interactive : undefined;
	// An interactive draft previews either version; both share the CSS.
	const html = editor.draft?.html;
	const css = editor.draft?.css;
	const fallbackHtml = interactive?.fallbackHtml;
	const showStatic = version === 'static' && fallbackHtml !== undefined;
	const source = useMemo(
		() =>
			html === undefined || css === undefined
				? null
				: { html: showStatic ? (fallbackHtml ?? '') : html, css },
		[html, css, fallbackHtml, showStatic]
	);
	// Runs whether or not the preview is showing, so Tailwind's problems reach the code too.
	const preview = useLivePreview(source);
	const [reducedMotion, setReducedMotion] = useState(false);
	// Set while the code is showing, for the Images panel's Insert and the checks' Go to. A Go to
	// with the code hidden shows it first and runs once the code panel is ready.
	const controls = useRef<CodeControls | null>(null);
	const whenShown = useRef<((c: CodeControls) => void) | null>(null);
	const onControlsReady = useCallback((ready: CodeControls | null) => {
		controls.current = ready;
		if (ready && whenShown.current) {
			whenShown.current(ready);
			whenShown.current = null;
		}
	}, []);
	// The preview is always in the middle and the code's sidebar shows or hides beside it. A phone
	// has room for one of them, and starts with the code.
	const phone = useIsMobile();
	const [codeOpen, setCodeOpen] = useState(true);
	const showPreview = !phone || !codeOpen;
	const components = useComponents(editor, controls);
	// The Interactive version runs on the frames server, from the CSS as compiled for the preview.
	const compiledCss =
		css === undefined
			? null
			: !usesTailwind(css)
				? css
				: preview.tailwind.css === css
					? preview.tailwind.compiled
					: null;
	const live = useInteractivePreview({
		templateId: templateId as Id<'templates'>,
		enabled: interactive !== undefined && !showStatic && showPreview,
		html: html ?? '',
		css: compiledCss,
		manifest: interactive?.manifest ?? []
	});
	// The right sidebar shows for an interactive draft, and for a static one once the designer opens
	// it. Without the room for it, the components open over the page instead.
	const wide = useMediaQuery('(min-width: 1024px)');
	const [rightChosen, setRightChosen] = useState<boolean | null>(null);
	const [sheetOpen, setSheetOpen] = useState(false);
	const rightOpen = interactiveOn && wide && (rightChosen ?? interactive !== undefined);
	const showComponents = (open: boolean) => (wide ? setRightChosen(open) : setSheetOpen(open));
	const liveCanvas = interactive
		? {
				state: live.state,
				reducedMotion,
				onReducedMotion: setReducedMotion,
				onSelect: (slot: number) => {
					if (slot >= interactive.manifest.length) return;
					components.setSelected(slot);
					showComponents(true);
				},
				onStatus: live.onStatus
			}
		: undefined;
	/** Runs `go` on the code panel, showing the code first if it's hidden. */
	const withCode = (go: (c: CodeControls) => void) => {
		setSheetOpen(false);
		if (controls.current) go(controls.current);
		else {
			whenShown.current = go;
			setCodeOpen(true);
		}
	};
	const [previewWidth, setPreviewWidth] = useState<PreviewWidth>(defaultPreviewWidth);
	// A phone has no width control, so its preview fills the screen.
	const frameWidth = phone ? null : previewFrameWidth(previewWidth);

	// Closing or reloading the tab with edits not yet saved asks first.
	const unsaved = editor.status.kind !== 'saved';
	useEffect(() => {
		if (!unsaved) return;
		const warn = (event: BeforeUnloadEvent) => event.preventDefault();
		window.addEventListener('beforeunload', warn);
		return () => window.removeEventListener('beforeunload', warn);
	}, [unsaved]);

	if (!editor.template || !editor.draft) return <EditorSkeleton />;
	const name = editor.template.name;

	/** Where you are, over the code; in the bar while the code is hidden. */
	const identity = (
		<div className="flex min-w-0 flex-1 items-center gap-1">
			<BackButton editor={editor} templateId={editor.template._id} />
			<NameMenu editor={editor} />
			{interactive ? (
				<Badge variant="outline" className="@max-3xl/bar:hidden">
					Interactive
				</Badge>
			) : null}
			<HistorySheet editor={editor} />
		</div>
	);
	/** Images and snippets, over the components; in the bar while those are hidden. */
	const tools = (
		<>
			<ImagesSheet
				publisherId={editor.template.publisherId}
				templateId={editor.template._id}
				onInsert={(text, select) => {
					if (controls.current) controls.current.insertHtml(text, select);
					// With only the preview showing, the image goes at the top of the HTML.
					else if (editor.draft) editor.setHtml(`${text}\n${editor.draft.html}`);
				}}
			/>
			<SnippetsSheet
				publisherId={editor.template.publisherId}
				css={editor.draft.css}
				selectedHtml={() => controls.current?.selectedHtml() ?? ''}
				onInsert={(html) => {
					if (controls.current) controls.current.insertHtml(html);
					// With only the preview showing, the snippet goes at the end of the HTML.
					else if (editor.draft) editor.setHtml(`${editor.draft.html}\n${html}`);
				}}
			/>
		</>
	);
	const componentsButton = interactiveOn ? (
		<Button
			variant="ghost"
			size="icon-sm"
			aria-label="Components panel"
			aria-expanded={wide ? rightOpen : sheetOpen}
			title={rightOpen ? 'Hide components' : 'Show components'}
			onClick={() => showComponents(!rightOpen)}
		>
			<PanelRightIcon />
		</Button>
	) : null;
	const code = (
		<CodePanel editor={editor} tailwind={preview.tailwind} onControlsReady={onControlsReady} />
	);
	const componentsPanel = (
		<ComponentsPanel
			interactive={components.interactive}
			problems={components.problems}
			selected={components.selected}
			onSelect={components.setSelected}
			onInsert={components.insert}
			onRemove={components.remove}
			onMove={components.move}
			onChangeProps={components.changeProps}
			onGo={(problem) =>
				withCode((c) => c.showFile(problem.where === 'Static version' ? 'static' : 'html'))
			}
			onMakeStatic={() => {
				components.makeStatic();
				showComponents(false);
			}}
		/>
	);

	return (
		<SidebarProvider
			open={codeOpen}
			onOpenChange={setCodeOpen}
			className="h-svh min-h-0 flex-col overflow-hidden"
		>
			<ConflictBanner editor={editor} />
			<div className="flex min-h-0 flex-1">
				{/* The preview's frame would take the pointer from a drag that passes over it. */}
				<ResizablePanelGroup
					orientation="horizontal"
					className="min-w-0 flex-1 has-[[data-separator=active]]:[&_iframe]:pointer-events-none"
				>
					{codeOpen && !phone ? (
						<>
							<ResizablePanel
								id="code"
								defaultSize="320px"
								minSize="300px"
								maxSize="320px"
								groupResizeBehavior="preserve-pixel-size"
							>
								<section aria-label="Code" className="h-full">
									<Sidebar collapsible="none" className="w-full">
										<SidebarHeader className="h-14 shrink-0 flex-row items-center border-b">
											{identity}
										</SidebarHeader>
										<div className="min-h-0 flex-1 bg-background">{code}</div>
									</Sidebar>
								</section>
							</ResizablePanel>
							<ResizableHandle aria-label="Resize the code" />
						</>
					) : null}
					<ResizablePanel id="preview" minSize={phone ? undefined : '380px'}>
						<SidebarInset className="h-full min-h-0 bg-muted/60">
							<h1 className="sr-only">{name}</h1>
							<header className="@container/bar shrink-0 bg-background">
								<div className="flex h-14 items-center gap-2 border-b px-2">
									{/* Left: the code's sidebar, and where you are while it's hidden */}
									<div className="flex min-w-0 flex-1 basis-0 items-center gap-1">
										{phone ? null : (
											<Button
												variant="ghost"
												size="icon-sm"
												aria-label="Code panel"
												aria-expanded={codeOpen}
												title={codeOpen ? 'Hide the code' : 'Show the code'}
												onClick={() => setCodeOpen(!codeOpen)}
											>
												<PanelLeftIcon />
											</Button>
										)}
										{phone || !codeOpen ? identity : null}
									</div>

									{/* Middle: how wide the preview is */}
									{phone ? null : <WidthMenu value={previewWidth} onChange={setPreviewWidth} />}

									{/* Right: is it safe, publishing, and the components' sidebar */}
									<div className="flex flex-1 basis-0 items-center justify-end gap-2">
										{phone || rightOpen ? null : tools}
										<SaveStatus status={editor.status} />
										<PublishPanel
											editor={editor}
											tailwind={preview.tailwind}
											templateId={editor.template._id}
											publisherId={editor.template.publisherId}
											onGoTo={(place) => {
												if (place.from === null || place.to === null) return;
												const { language, from, to } = place;
												withCode((c) => c.reveal(language, from, to));
											}}
											onShowStatic={() => withCode((c) => c.showFile('static'))}
										/>
										{phone ? null : componentsButton}
									</div>
								</div>
								{phone ? (
									<div className="flex h-12 items-center gap-2 border-b px-2">
										<ToggleGroup
											size="sm"
											variant="outline"
											spacing={0}
											value={[codeOpen ? 'code' : 'preview']}
											onValueChange={(next) => next.length && setCodeOpen(next[0] === 'code')}
											aria-label="Show"
											className="me-auto"
										>
											<ToggleGroupItem value="code">
												<CodeXmlIcon />
												Code
											</ToggleGroupItem>
											<ToggleGroupItem value="preview">
												<EyeIcon />
												Preview
											</ToggleGroupItem>
										</ToggleGroup>
										{tools}
										{componentsButton}
									</div>
								) : null}
							</header>
							<div className="shrink-0 px-3 pt-2 empty:hidden">
								<PublishStatusLine templateId={editor.template._id} />
							</div>
							<div className="min-h-0 flex-1">
								{showPreview ? (
									<Canvas
										promotion={preview.promotion}
										name={name}
										width={frameWidth}
										version={interactive ? (showStatic ? 'static' : 'interactive') : undefined}
										onVersion={setVersion}
										live={liveCanvas}
									/>
								) : (
									<div className="h-full bg-background">{code}</div>
								)}
							</div>
						</SidebarInset>
					</ResizablePanel>
				</ResizablePanelGroup>
				{rightOpen ? (
					<section aria-label="Components" className="w-80 shrink-0 border-s">
						<Sidebar collapsible="none" className="w-full">
							<SidebarHeader className="h-14 shrink-0 flex-row items-center border-b *:flex-1">
								{tools}
							</SidebarHeader>
							{componentsPanel}
						</Sidebar>
					</section>
				) : null}
			</div>
			<Sheet open={sheetOpen && !wide && interactiveOn} onOpenChange={setSheetOpen}>
				<SheetContent side="right" className="gap-0">
					<SheetHeader className="border-b">
						<SheetTitle>Components</SheetTitle>
						<SheetDescription>The interactive parts of this promotion.</SheetDescription>
					</SheetHeader>
					{componentsPanel}
				</SheetContent>
			</Sheet>
		</SidebarProvider>
	);
}

/** Shown in place of the editor when the template can't be opened. */
export function EditorUnavailable({ children }: { children?: React.ReactNode }) {
	return (
		<div className="flex h-svh flex-col bg-background">
			<header className="flex h-14 shrink-0 items-center px-3">
				<Link href={studioHref} className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
					<ChevronLeftIcon />
					Studio
				</Link>
			</header>
			<main className="min-h-0 flex-1">
				<StateMessage words={templateUnavailable}>{children}</StateMessage>
			</main>
		</div>
	);
}
