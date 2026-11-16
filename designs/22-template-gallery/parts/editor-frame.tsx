'use client';

// The studio editor (07, option 4, as built): one slim bar, the code and a large preview. Each
// option puts its way to snippets in the bar's right-hand slot, or beside the code.
import { ChevronLeftIcon, CodeXmlIcon, EyeIcon } from 'lucide-react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { CodePanel } from '@/designs/07-studio-editor/parts/code-panel';
import type { Editor } from '@/designs/07-studio-editor/parts/editor-state';

export function EditorFrame({
	editor,
	actions,
	side,
	children
}: {
	editor: Editor;
	/** The bar's right-hand side. */
	actions?: React.ReactNode;
	/** A panel docked to the left of the code. */
	side?: React.ReactNode;
	/** Dialogs and sheets. */
	children?: React.ReactNode;
}) {
	return (
		<div className="flex h-svh flex-col bg-muted/60">
			<header className="grid h-14 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-3">
				<div className="flex min-w-0 items-center gap-1">
					<Button variant="ghost" size="icon-sm" aria-label="Back to the studio">
						<ChevronLeftIcon />
					</Button>
					<span className="truncate text-sm font-medium">{editor.name}</span>
				</div>
				<ToggleGroup
					multiple
					size="sm"
					variant="outline"
					spacing={0}
					value={['code', 'preview']}
					aria-label="Show"
					className="rounded-full bg-background"
				>
					<ToggleGroupItem value="code" className="rounded-s-full ps-3">
						<CodeXmlIcon />
						Code
					</ToggleGroupItem>
					<ToggleGroupItem value="preview" className="rounded-e-full pe-3">
						<EyeIcon />
						Preview
					</ToggleGroupItem>
				</ToggleGroup>
				<div className="flex justify-end gap-2">{actions}</div>
			</header>
			<main className="flex min-h-0 flex-1">
				{side}
				<ResizablePanelGroup orientation="horizontal" className="min-w-0 flex-1">
					<ResizablePanel defaultSize="40" minSize="25">
						<div className="h-full p-2 pe-1">
							<div className="h-full overflow-hidden rounded-2xl border bg-background">
								<CodePanel editor={editor} />
							</div>
						</div>
					</ResizablePanel>
					<ResizableHandle aria-label="Resize panels" className="bg-transparent" />
					<ResizablePanel defaultSize="60" minSize="25">
						<div className="h-full p-2 ps-1">
							<div className="h-full overflow-hidden rounded-2xl border bg-background shadow-sm">
								<PromotionFrame
									promotion={editor.promotion}
									title={`Live preview of ${editor.name}`}
								/>
							</div>
						</div>
					</ResizablePanel>
				</ResizablePanelGroup>
			</main>
			{children}
		</div>
	);
}
