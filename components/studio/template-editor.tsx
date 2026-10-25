'use client';

// The studio editor from the chosen design (07, option 4: clean canvas), at
// `/studio/templates/[templateId]`: one slim bar, the code and a large rounded preview.
//
// Issue 42 builds the bar's left and the save state, Code / Preview, and the code panel. The
// width control (issue 45), Use Tailwind CSS (43) and the Publish panel with its checks (47,
// Phase 5) join the bar later. Until then the preview fills its pane.
import { ChevronLeftIcon, CodeXmlIcon, EyeIcon, FileXIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDeferredValue, useEffect, useState } from 'react';
import { StateMessage } from '@/components/inbox/states';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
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
import { studioHref } from '@/lib/studio';
import { cn } from '@/lib/utils';
import { CodePanel } from './code-panel';
import { ConflictBanner } from './conflict-banner';
import { HistorySheet } from './history-sheet';
import { NameMenu } from './name-menu';
import { SaveStatus } from './save-status';
import { useTemplateEditor, type TemplateEditor } from './use-template-editor';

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
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label="Back to the studio"
				nativeButton={false}
				render={
					<Link
						href={studioHref}
						onNavigate={(event) => {
							if (editor.status.kind === 'saved') return;
							event.preventDefault();
							void editor.flush().then((outcome) => {
								if (outcome === 'saved') router.push(studioHref);
								else setAsking(true);
							});
						}}
					/>
				}
			>
				<ChevronLeftIcon />
			</Button>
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

// The promotion is the one thing on the page with colour; it gets the room and the frame.
function Canvas({ editor, name }: { editor: TemplateEditor; name: string }) {
	// Typing stays responsive; the frame catches up when React has time.
	const promotion = useDeferredValue(editor.draft);
	if (!promotion) return null;
	return (
		<div className="flex h-full justify-center overflow-x-auto p-2 ps-1">
			<div className="h-full w-full overflow-hidden rounded-2xl border bg-background shadow-sm">
				<PromotionFrame promotion={promotion} title={`Live preview of ${name}`} />
			</div>
		</div>
	);
}

function CodeCard({ editor, className }: { editor: TemplateEditor; className?: string }) {
	return (
		<div className={cn('h-full p-2', className)}>
			<div className="h-full overflow-hidden rounded-2xl border bg-background">
				<CodePanel editor={editor} />
			</div>
		</div>
	);
}

export function TemplateEditorScreen({ templateId }: { templateId: string }) {
	const editor = useTemplateEditor(templateId);
	// Code and Preview are independent toggles; at least one stays on. Phones start with the
	// code alone: side by side, neither has room. (Rendered only in the browser, after sign-in.)
	const [views, setViews] = useState<string[]>(() =>
		window.matchMedia('(max-width: 767px)').matches ? ['code'] : ['code', 'preview']
	);
	const showCode = views.includes('code');
	const showPreview = views.includes('preview');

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
					<HistorySheet editor={editor} />
				</div>

				{/* Middle: what you are looking at */}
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

				{/* Right: is it safe */}
				<div className="flex items-center justify-end gap-3">
					<SaveStatus status={editor.status} />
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
							<Canvas editor={editor} name={name} />
						</ResizablePanel>
					</ResizablePanelGroup>
				) : showCode ? (
					<CodeCard editor={editor} />
				) : (
					<Canvas editor={editor} name={name} />
				)}
			</main>
		</div>
	);
}

/** Shown in place of the editor when the template can't be opened. */
export function EditorUnavailable({ children }: { children?: React.ReactNode }) {
	return (
		<div className="flex h-svh flex-col bg-background">
			<header className="flex h-14 shrink-0 items-center px-3">
				<Button variant="ghost" size="sm" nativeButton={false} render={<Link href={studioHref} />}>
					<ChevronLeftIcon />
					Studio
				</Button>
			</header>
			<main className="min-h-0 flex-1">
				<StateMessage words={templateUnavailable}>{children}</StateMessage>
			</main>
		</div>
	);
}
