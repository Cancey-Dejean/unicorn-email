'use client';

// The studio editor from the chosen design (07, option 4: clean canvas), at
// `/studio/templates/[templateId]`: one slim bar, the code and a large rounded preview.
//
// Issue 42 builds the bar's left and the save state, Code / Preview, and the code panel; issue
// 45 the width control and the debounced live preview; issue 43 Tailwind in the preview; issue
// 47 the Publish panel's checks, and 48 publishing from it, with a status line under the bar.
// Issue 77 adds interactive promotions (design 29): a badge, the components panel down the right,
// the static version's tab, and Interactive / Static above the canvas, while the
// `interactivePromotions` flag is on.
import { useQuery } from 'convex/react';
import { ChevronLeftIcon, CodeXmlIcon, EyeIcon, FileXIcon, PuzzleIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StateMessage } from '@/components/inbox/states';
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
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { defaultPreviewWidth, previewFrameWidth, type PreviewWidth } from '@/lib/preview-width';
import { api } from '@/convex/_generated/api';
import { studioHref } from '@/lib/studio';
import { cn } from '@/lib/utils';
import { CodePanel, type CodeControls } from './code-panel';
import { ConflictBanner } from './conflict-banner';
import { HistorySheet } from './history-sheet';
import { ImagesSheet } from './images-sheet';
import { ComponentsPanel } from './interactive/components-panel';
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

/** The bar and a placeholder body, while the template loads. */
export function EditorSkeleton() {
	return (
		<div className="flex h-svh flex-col bg-muted/60" aria-busy="true">
			<header className="flex h-14 shrink-0 items-center gap-2 px-3">
				<Skeleton className="size-7" />
				<Skeleton className="h-4 w-40" />
			</header>
			<div className="grid min-h-0 flex-1 gap-2 p-2 md:grid-cols-[2fr_3fr]">
				<Skeleton className="rounded-2xl" />
				<Skeleton className="rounded-2xl max-md:hidden" />
			</div>
		</div>
	);
}

/**
 * Back to the studio. With edits still to save it saves them first; if they can't be saved it
 * asks before leaving them behind.
 */
function BackButton({ editor }: { editor: TemplateEditor }) {
	const router = useRouter();
	const [asking, setAsking] = useState(false);
	return (
		<>
			<Link
				href={studioHref}
				aria-label="Back to the studio"
				className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
				onNavigate={(event) => {
					if (editor.status.kind === 'saved') return;
					event.preventDefault();
					void editor.flush().then((outcome) => {
						if (outcome === 'saved') router.push(studioHref);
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
								router.push(studioHref);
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

// The promotion is the one thing on the page with colour; it gets the room and the frame. The
// frame is the reader's own `PromotionFrame`, at the width the bar's preset gives it; wider than
// the canvas, it scrolls sideways rather than shrinking. The width is the frame's own, inside the
// border.
/** Which version of an interactive draft the canvas shows. */
type Version = 'interactive' | 'static';

function Canvas({
	promotion,
	name,
	width,
	version,
	onVersion
}: {
	promotion: LivePreview['promotion'];
	name: string;
	width: number | null;
	/** Set for an interactive draft, with the switch between its two versions. */
	version?: Version;
	onVersion?: (version: Version) => void;
}) {
	if (!promotion) return null;
	return (
		<div className="flex h-full flex-col gap-2 p-2 ps-1">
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
				</div>
			) : null}
			<div className="flex min-h-0 flex-1 justify-center-safe overflow-x-auto">
				<div
					data-slot="preview-canvas"
					className="box-content h-full max-w-none shrink-0 overflow-hidden rounded-2xl border bg-background shadow-sm"
					style={{ width: width ? `${width}px` : '100%' }}
				>
					<PromotionFrame
						promotion={promotion}
						title={version === 'static' ? `Static version of ${name}` : `Live preview of ${name}`}
					/>
				</div>
			</div>
			{version ? (
				<p className="text-center text-xs text-muted-foreground">
					{version === 'static'
						? 'Static version: what readers see without script.'
						: 'Components don’t show in the preview yet: their slots are left empty.'}
				</p>
			) : null}
		</div>
	);
}

function CodeCard({
	editor,
	tailwind,
	onControlsReady,
	className
}: {
	editor: TemplateEditor;
	tailwind: LivePreview['tailwind'];
	onControlsReady: (controls: CodeControls | null) => void;
	className?: string;
}) {
	return (
		<div className={cn('h-full p-2', className)}>
			<div className="h-full overflow-hidden rounded-2xl border bg-background">
				<CodePanel editor={editor} tailwind={tailwind} onControlsReady={onControlsReady} />
			</div>
		</div>
	);
}

export function TemplateEditorScreen({ templateId }: { templateId: string }) {
	const editor = useTemplateEditor(templateId);
	const interactiveOn = useQuery(api.featureFlags.interactiveStudio, {}) === true;
	const [version, setVersion] = useState<Version>('interactive');
	const interactive = editor.draft?.interactive;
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
	// Code and Preview are independent toggles; at least one stays on. Phones start with the
	// code alone: side by side, neither has room. (Rendered only in the browser, after sign-in.)
	const [views, setViews] = useState<string[]>(() =>
		window.matchMedia('(max-width: 767px)').matches ? ['code'] : ['code', 'preview']
	);
	const showCode = views.includes('code');
	const showPreview = views.includes('preview');
	const components = useComponents(editor, controls);
	// The panel shows for an interactive draft; for a static one, once the designer opens it.
	const [panelOpen, setPanelOpen] = useState(false);
	const showPanel = interactiveOn && (interactive !== undefined || panelOpen);
	/** Runs `go` on the code panel, showing the code first if it's hidden. */
	const withCode = (go: (c: CodeControls) => void) => {
		if (controls.current) go(controls.current);
		else {
			whenShown.current = go;
			setViews((current) => [...new Set([...current, 'code'])]);
		}
	};
	const [previewWidth, setPreviewWidth] = useState<PreviewWidth>(defaultPreviewWidth);
	const frameWidth = previewFrameWidth(previewWidth);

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

	return (
		<div className="flex h-svh flex-col bg-muted/60">
			<header className="grid h-14 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-3 max-sm:grid-cols-[minmax(0,1fr)_auto_auto] max-sm:gap-1.5 max-sm:px-2">
				{/* Left: where you are, and the rarely-needed tools */}
				<div className="flex min-w-0 items-center gap-1">
					<BackButton editor={editor} />
					<h1 className="sr-only">{name}</h1>
					<NameMenu editor={editor} />
					{interactive ? (
						<Badge variant="outline" className="max-md:hidden">
							Interactive
						</Badge>
					) : null}
					<HistorySheet editor={editor} />
				</div>

				{/* Middle: what you are looking at, and how wide */}
				<div className="flex items-center gap-2 max-sm:gap-1">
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
					{/* On a phone the preview is already about as narrow as the narrowest preset. */}
					{showPreview ? (
						<div className="max-sm:hidden">
							<WidthMenu value={previewWidth} onChange={setPreviewWidth} />
						</div>
					) : null}
				</div>

				{/* Right: images, snippets, and is it safe */}
				<div className="flex items-center justify-end gap-3 max-sm:gap-1.5">
					{interactiveOn && !showPanel ? (
						<Button
							variant="ghost"
							size="sm"
							className="max-lg:hidden"
							onClick={() => setPanelOpen(true)}
						>
							<PuzzleIcon />
							Components
						</Button>
					) : null}
					<ImagesSheet
						publisherId={editor.template.publisherId}
						onInsert={(text, select) => {
							if (controls.current) controls.current.insertHtml(text, select);
							// With only the preview showing, the image goes at the top of the HTML.
							else if (editor.draft) editor.setHtml(`${text}\n${editor.draft.html}`);
						}}
					/>
					<SnippetsSheet
						publisherId={editor.template.publisherId}
						css={editor.draft?.css ?? ''}
						selectedHtml={() => controls.current?.selectedHtml() ?? ''}
						onInsert={(html) => {
							if (controls.current) controls.current.insertHtml(html);
							// With only the preview showing, the snippet goes at the end of the HTML.
							else if (editor.draft) editor.setHtml(`${editor.draft.html}\n${html}`);
						}}
					/>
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
					/>
				</div>
			</header>

			<PublishStatusLine templateId={editor.template._id} />
			<ConflictBanner editor={editor} />

			<main className="flex min-h-0 flex-1">
				<div className="min-w-0 flex-1">
					{showCode && showPreview ? (
						<ResizablePanelGroup orientation="horizontal">
							<ResizablePanel defaultSize="40" minSize="25">
								<CodeCard
									editor={editor}
									tailwind={preview.tailwind}
									onControlsReady={onControlsReady}
									className="pe-1"
								/>
							</ResizablePanel>
							<ResizableHandle aria-label="Resize panels" className="bg-transparent" />
							<ResizablePanel defaultSize="60" minSize="25">
								<Canvas
									promotion={preview.promotion}
									name={name}
									width={frameWidth}
									version={interactive ? (showStatic ? 'static' : 'interactive') : undefined}
									onVersion={setVersion}
								/>
							</ResizablePanel>
						</ResizablePanelGroup>
					) : showCode ? (
						<CodeCard
							editor={editor}
							tailwind={preview.tailwind}
							onControlsReady={onControlsReady}
						/>
					) : (
						<Canvas
							promotion={preview.promotion}
							name={name}
							width={frameWidth}
							version={interactive ? (showStatic ? 'static' : 'interactive') : undefined}
							onVersion={setVersion}
						/>
					)}
				</div>
				{showPanel ? (
					<ComponentsPanel
						interactive={components.interactive}
						problems={components.problems}
						selected={components.selected}
						onSelect={components.setSelected}
						onInsert={components.insert}
						onRemove={components.remove}
						onChangeProps={components.changeProps}
						onGo={(problem) =>
							withCode((c) => c.showFile(problem.where === 'Static version' ? 'static' : 'html'))
						}
						onMakeStatic={() => {
							components.makeStatic();
							setPanelOpen(false);
						}}
						onClose={interactive ? undefined : () => setPanelOpen(false)}
					/>
				) : null}
			</main>
		</div>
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
