'use client';

// 07 Studio editor · Option 1: Code and preview side by side, checks in a bottom panel
//
// Mobbin references (researched through the Mobbin MCP):
// - Codecademy — https://mobbin.com/screens/e2b573e0-cea5-439f-9c34-33a811e05340
//   Taken: file tabs above the code on the left, the rendered page on the right, one divider.
// - Customer.io — https://mobbin.com/screens/3dee539c-7dd1-454f-a48a-01b54af3ef03
//   Taken: "Last saved" beside the name, and a Review errors control in the bar that opens the
//   list of problems.
import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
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

export default function BottomPanelEditor() {
	const editor = useEditor();
	const [panel, setPanel] = useState('checks');
	const [open, setOpen] = useState(true);

	return (
		<div className="flex h-svh flex-col bg-background">
			<EditorHeader editor={editor} />
			<ConflictBanner editor={editor} />

			<ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
				<ResizablePanel defaultSize="45" minSize="25">
					<CodePanel editor={editor} />
				</ResizablePanel>
				<ResizableHandle aria-label="Resize panels" withHandle />
				<ResizablePanel defaultSize="55" minSize="25">
					<Preview editor={editor} />
				</ResizablePanel>
			</ResizablePanelGroup>

			{/* Bottom panel: checks, details and history share one strip that can be collapsed. */}
			<Tabs
				value={panel}
				onValueChange={(value) => setPanel(String(value))}
				className="shrink-0 gap-0 border-t"
			>
				<div className="flex h-10 items-center gap-2 px-2">
					<TabsList className="h-8" aria-label="Panel">
						<TabsTrigger value="checks" onClick={() => setOpen(true)}>
							Checks <ChecksSummary editor={editor} />
						</TabsTrigger>
						<TabsTrigger value="details" onClick={() => setOpen(true)}>
							Details
						</TabsTrigger>
						<TabsTrigger value="history" onClick={() => setOpen(true)}>
							History
						</TabsTrigger>
					</TabsList>
					<Button
						variant="ghost"
						size="icon-sm"
						className="ms-auto"
						aria-label={open ? 'Collapse panel' : 'Expand panel'}
						aria-expanded={open}
						onClick={() => setOpen(!open)}
					>
						{open ? <ChevronDownIcon /> : <ChevronUpIcon />}
					</Button>
				</div>
				{open ? (
					<div className="h-52 overflow-y-auto border-t p-4">
						<TabsContent value="checks">
							<Checks editor={editor} columns />
						</TabsContent>
						<TabsContent value="details">
							<Details editor={editor} inline />
						</TabsContent>
						<TabsContent value="history" className="max-w-2xl">
							<History editor={editor} />
						</TabsContent>
					</div>
				) : null}
			</Tabs>
		</div>
	);
}
