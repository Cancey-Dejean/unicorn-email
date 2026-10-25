'use client';

// 11 Studio assets · Option 3: Images in the editor
//
// Images are uploaded and picked where they're used: an Images button in the editor's bar
// (07, option 4) opens a side panel with a drop zone and the publisher's images. Insert puts an
// <img> tag at the cursor in the HTML. The sidebar's Assets entry opens the same panel's list as
// a page, for tidying up.
//
// Mobbin references (researched through the Mobbin MCP):
// - HubSpot — https://mobbin.com/screens/e317e224-c24c-4532-8da1-68ea4d7536e2
//   Taken: a "Select image" panel over the email editor, recent images first, Upload at the foot.
// - AutoSend — https://mobbin.com/screens/b633c06d-dc0b-44a6-9e8d-f0e464a967d2
//   Taken: a drop zone above the image library, with the formats and size limit in one line,
//   in a code-first email editor.
// - Churnkey — https://mobbin.com/screens/78e86280-2720-49ca-84e3-b0b079ce796b
//   Taken: the drop zone with a progress bar under it while the file uploads.
import { ChevronLeftIcon, CodeXmlIcon, EyeIcon, ImageIcon, UploadIcon } from 'lucide-react';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { CodePanel } from '../07-studio-editor/parts/code-panel';
import { useEditor } from '../07-studio-editor/parts/editor-state';
import { AssetImage } from './parts/asset-image';
import { AssetMenu } from './parts/asset-menu';
import { allowedTypesText, formatSize, imgTag, useAssetLibrary } from './parts/assets';
import { Copied, Refusals, UploadRows } from './parts/upload-feedback';

export default function ImagesInTheEditor() {
	const editor = useEditor();
	const library = useAssetLibrary();
	const [open, setOpen] = useState(true);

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
				<div className="flex justify-end">
					<Button
						variant="outline"
						size="sm"
						className="rounded-full"
						onClick={() => setOpen(true)}
					>
						<ImageIcon />
						Images
					</Button>
				</div>
			</header>
			<main className="min-h-0 flex-1">
				<ResizablePanelGroup orientation="horizontal">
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

			<Sheet open={open} onOpenChange={setOpen}>
				<SheetContent side="right" className="sm:max-w-md">
					<SheetHeader>
						<SheetTitle>Images</SheetTitle>
						<SheetDescription>
							Insert puts an &lt;img&gt; tag at the cursor in the HTML.
						</SheetDescription>
					</SheetHeader>
					<div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto px-4 pb-4">
						<button
							type="button"
							onClick={library.upload}
							onDragOver={(event) => event.preventDefault()}
							onDrop={(event) => {
								event.preventDefault();
								library.upload();
							}}
							className="grid justify-items-center gap-1 rounded-lg border border-dashed p-6 text-center text-sm hover:bg-accent/50"
						>
							<UploadIcon className="size-5 text-muted-foreground" />
							<span className="font-medium">Drop images here, or choose files</span>
							<span className="text-xs text-muted-foreground">{allowedTypesText}</span>
						</button>
						<UploadRows library={library} />
						<Refusals library={library} />
						<ul className="grid gap-2">
							{library.assets.map((asset) => (
								<li key={asset.id} className="flex items-center gap-3 rounded-lg border p-2">
									<AssetImage asset={asset} className="size-12 shrink-0 rounded" />
									<div className="min-w-0 flex-1">
										<p className="truncate text-sm font-medium">{asset.name}</p>
										<p className="text-xs text-muted-foreground">
											{asset.type} · {formatSize(asset.size)}
										</p>
									</div>
									<Button
										size="sm"
										variant="secondary"
										onClick={() => {
											editor.setHtml(`${imgTag(asset)}\n${editor.html}`);
											setOpen(false);
										}}
									>
										Insert
									</Button>
									<AssetMenu asset={asset} library={library} />
								</li>
							))}
						</ul>
					</div>
				</SheetContent>
			</Sheet>
			<Copied library={library} />
		</div>
	);
}
