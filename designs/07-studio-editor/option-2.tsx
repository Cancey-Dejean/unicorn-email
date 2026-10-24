'use client';

// 07 Studio editor · Option 2: Code, preview and an inspector
//
// Mobbin references (researched through the Mobbin MCP):
// - AutoSend — https://mobbin.com/screens/d2d09f6f-8c93-4ee3-a969-a77f8733ec50
//   Taken: a properties column down the right edge beside the content, device toggle above it.
// - Base44 — https://mobbin.com/screens/d632edff-b5fd-4be3-ab76-0d5f61721f5b
//   Taken: code and preview as two titled panes, each with its own small toolbar.
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checks, ChecksSummary } from './parts/checks';
import { CodePanel } from './parts/code-panel';
import { ConflictBanner } from './parts/conflict-banner';
import { Details } from './parts/details';
import { EditorHeader } from './parts/editor-header';
import { useEditor } from './parts/editor-state';
import { History } from './parts/history';
import { Preview } from './parts/preview';

export default function InspectorEditor() {
	const editor = useEditor();

	return (
		<div className="flex h-svh flex-col bg-background">
			<EditorHeader editor={editor} />
			<ConflictBanner editor={editor} />

			<div className="flex min-h-0 flex-1">
				<ResizablePanelGroup orientation="horizontal" className="min-w-0 flex-1">
					<ResizablePanel defaultSize="45" minSize="25">
						<CodePanel editor={editor} />
					</ResizablePanel>
					<ResizableHandle aria-label="Resize panels" withHandle />
					<ResizablePanel defaultSize="55" minSize="25">
						<Preview editor={editor} />
					</ResizablePanel>
				</ResizablePanelGroup>

				{/* Inspector: always visible, so checks update beside the code as you type. */}
				<aside className="hidden w-80 shrink-0 flex-col border-s lg:flex" aria-label="Inspector">
					<Tabs defaultValue="checks" className="min-h-0 flex-1 gap-0">
						<div className="flex h-10 shrink-0 items-center border-b px-2">
							<TabsList className="h-8 w-full" aria-label="Inspector">
								<TabsTrigger value="checks">
									Checks <ChecksSummary editor={editor} />
								</TabsTrigger>
								<TabsTrigger value="details">Details</TabsTrigger>
								<TabsTrigger value="history">History</TabsTrigger>
							</TabsList>
						</div>
						<div className="min-h-0 flex-1 overflow-y-auto p-4">
							<TabsContent value="checks">
								<Checks editor={editor} />
							</TabsContent>
							<TabsContent value="details">
								<Details editor={editor} />
							</TabsContent>
							<TabsContent value="history">
								<History editor={editor} />
							</TabsContent>
						</div>
					</Tabs>
				</aside>
			</div>
		</div>
	);
}
