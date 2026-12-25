'use client';

// The editor's Images panel (design 11, option 3): upload or drop images, and insert one as an
// <img> tag at the cursor in the HTML, with the cursor left in its alt text. The same images
// and menu as the Assets page.
import { useQuery } from 'convex/react';
import { ImageIcon, UploadIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import {
	AssetImage,
	AssetMenu,
	Copied,
	dropTarget,
	formatSize,
	imgTag,
	Refusals,
	typeName,
	UploadRows,
	useCopy,
	useFilePicker
} from './assets/asset-parts';
import { allowedTypesText, useAssetUploads } from './assets/use-asset-uploads';

export function ImagesSheet({
	publisherId,
	onInsert
}: {
	publisherId: Id<'publishers'>;
	/** Puts the tag in the HTML; `select` is the part of it to leave selected (the alt text). */
	onInsert: (text: string, select: { from: number; to: number }) => void;
}) {
	const [open, setOpen] = useState(false);
	// An Insert waits for the panel to finish closing, so the code can take focus for the alt text.
	const pending = useRef<{ text: string; select: { from: number; to: number } } | null>(null);
	const assets = useQuery(api.assets.list, open ? { publisherId } : 'skip');
	const uploads = useAssetUploads(publisherId);
	const { picker, open: pick } = useFilePicker((files) => void uploads.uploadFiles(files));
	const { copied, copy } = useCopy();
	const drop = dropTarget((files) => void uploads.uploadFiles(files));

	return (
		<Sheet
			open={open}
			onOpenChange={setOpen}
			onOpenChangeComplete={(isOpen) => {
				if (isOpen || !pending.current) return;
				onInsert(pending.current.text, pending.current.select);
				pending.current = null;
			}}
		>
			<SheetTrigger
				render={<Button variant="outline" size="sm" className="bg-background" title="Images" />}
			>
				<ImageIcon />
				<span className="@max-4xl/bar:sr-only">Images</span>
			</SheetTrigger>
			<SheetContent
				side="right"
				className="sm:max-w-md"
				// After an Insert, focus goes to the code rather than back to the Images button.
				finalFocus={() => pending.current === null}
			>
				<SheetHeader>
					<SheetTitle>Images</SheetTitle>
					<SheetDescription>
						Insert puts an &lt;img&gt; tag at the cursor in the HTML.
					</SheetDescription>
				</SheetHeader>
				{/* Fades where there's more to scroll to. Browsers that can't tell show no fade, rather than
				    one that never goes; the scroll padding keeps what takes focus clear of it. */}
				<div className="grid min-h-0 flex-1 scroll-py-10 grid-cols-1 content-start gap-4 overflow-y-auto px-4 pb-4 supports-[animation-timeline:scroll()]:scroll-fade">
					{picker}
					<button
						type="button"
						onClick={pick}
						{...drop}
						className="grid justify-items-center gap-1 rounded-lg border border-dashed p-6 text-center text-sm outline-none hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50"
					>
						<UploadIcon className="size-5 text-muted-foreground" />
						<span className="font-medium">Drop images here, or choose files</span>
						<span className="text-xs text-muted-foreground">{allowedTypesText}</span>
					</button>
					<UploadRows uploads={uploads} />
					<Refusals uploads={uploads} />
					{assets === undefined ? (
						<div className="grid gap-2" aria-busy="true">
							{[0, 1, 2].map((i) => (
								<Skeleton key={i} className="h-16" />
							))}
						</div>
					) : assets.length === 0 ? (
						<p className="text-sm text-muted-foreground">No images yet.</p>
					) : (
						<ul className="grid grid-cols-1 gap-2" aria-label="Images">
							{assets.map((asset) => (
								<li key={asset._id} className="flex items-center gap-3 rounded-lg border p-2">
									<AssetImage asset={asset} className="size-12 shrink-0 rounded" />
									<div className="min-w-0 flex-1">
										<p className="truncate text-sm font-medium">{asset.name}</p>
										<p className="text-xs text-muted-foreground">
											{typeName(asset.contentType)} · {formatSize(asset.size)}
										</p>
									</div>
									<Button
										size="sm"
										variant="secondary"
										aria-label={`Insert ${asset.name}`}
										onClick={() => {
											const tag = imgTag(asset);
											// The empty alt="" sits just before the closing `">`.
											const alt = tag.length - 2;
											pending.current = { text: tag, select: { from: alt, to: alt } };
											setOpen(false);
										}}
									>
										Insert
									</Button>
									<AssetMenu asset={asset} copy={copy} />
								</li>
							))}
						</ul>
					)}
				</div>
				<Copied copied={copied} />
			</SheetContent>
		</Sheet>
	);
}
