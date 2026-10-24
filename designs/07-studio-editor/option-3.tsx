'use client';

// 07 Studio editor · Option 3: One thing at a time, checks at the publish button
//
// Mobbin references (researched through the Mobbin MCP):
// - Bolt.new — https://mobbin.com/screens/c69383d1-1eab-438b-b9aa-a36dff219c28
//   Taken: a Code / Preview switch at the top of the work area instead of permanent panes.
// - Klaviyo — https://mobbin.com/screens/f7e23172-ac84-4f27-9370-c0631b683457
//   Taken: the device toggle centred above a preview that sits on a dark canvas.
// - Lovable — https://mobbin.com/screens/ffab5d4d-65c1-420f-befc-05fd2e9bb2de
//   Taken: pressing Publish opens a small panel with the scan result and its warning count
//   before anything is published.
import { ArrowRightIcon, HistoryIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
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
import { Checks, ChecksSummary } from './parts/checks';
import { CodePanel } from './parts/code-panel';
import { ConflictBanner } from './parts/conflict-banner';
import { Details } from './parts/details';
import { EditorHeader } from './parts/editor-header';
import { useEditor } from './parts/editor-state';
import { History } from './parts/history';
import { Preview } from './parts/preview';

type Mode = 'code' | 'split' | 'preview';
const isMode = (value: unknown): value is Mode =>
	value === 'code' || value === 'split' || value === 'preview';

export default function OneThingAtATime() {
	const editor = useEditor();
	const [mode, setMode] = useState<Mode>('split');
	const [checksOpen, setChecksOpen] = useState(true);
	const blocking = editor.count.blocking;

	return (
		<div className="flex h-svh flex-col bg-background">
			<EditorHeader
				editor={editor}
				middle={
					<ToggleGroup
						size="sm"
						variant="outline"
						spacing={0}
						value={[mode]}
						onValueChange={(value) => isMode(value[0]) && setMode(value[0])}
						aria-label="View"
						className="mx-auto max-md:hidden"
					>
						<ToggleGroupItem value="code">Code</ToggleGroupItem>
						<ToggleGroupItem value="split">Split</ToggleGroupItem>
						<ToggleGroupItem value="preview">Preview</ToggleGroupItem>
					</ToggleGroup>
				}
				publish={
					<>
						<Sheet>
							<SheetTrigger
								render={<Button variant="ghost" size="icon-sm" aria-label="Revision history" />}
							>
								<HistoryIcon />
							</SheetTrigger>
							<SheetContent side="right">
								<SheetHeader>
									<SheetTitle>Revision history</SheetTitle>
									<SheetDescription>Every save is kept. Restore any of them.</SheetDescription>
								</SheetHeader>
								<div className="px-4">
									<History editor={editor} />
								</div>
							</SheetContent>
						</Sheet>
						{/* Checks live at the point of publishing rather than in a permanent panel. */}
						<Popover open={checksOpen} onOpenChange={setChecksOpen}>
							<PopoverTrigger render={<Button size="sm" />}>
								Publish <ChecksSummary editor={editor} />
							</PopoverTrigger>
							<PopoverContent align="end" className="max-h-[70svh] w-96 overflow-y-auto">
								<h2 className="font-medium">Before you publish</h2>
								<p className="mb-4 text-sm text-muted-foreground">
									{blocking
										? `Fix ${blocking} ${blocking === 1 ? 'problem' : 'problems'} to continue.`
										: 'Nothing is stopping you.'}
								</p>
								<Checks editor={editor} />
								<Button className="mt-4 w-full" disabled={!editor.canPublish}>
									Continue to publish <ArrowRightIcon />
								</Button>
							</PopoverContent>
						</Popover>
					</>
				}
			/>
			<ConflictBanner editor={editor} />

			{/* Subject and preheader stay in view above the work area, like the top of a message. */}
			<div className="shrink-0 border-b px-4 py-3">
				<Details editor={editor} inline />
			</div>

			{mode === 'split' ? (
				<ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
					<ResizablePanel defaultSize="45" minSize="25">
						<CodePanel editor={editor} />
					</ResizablePanel>
					<ResizableHandle aria-label="Resize panels" withHandle />
					<ResizablePanel defaultSize="55" minSize="25">
						<Preview editor={editor} />
					</ResizablePanel>
				</ResizablePanelGroup>
			) : (
				<div className="min-h-0 flex-1">
					{mode === 'code' ? <CodePanel editor={editor} /> : <Preview editor={editor} />}
				</div>
			)}
		</div>
	);
}
