'use client';

// The editor's Images panel (design 11, option 3): upload or drop images, and insert one as an
// <img> tag at the cursor in the HTML, with the cursor left in its alt text. The same images
// and menu as the Assets page. A check marks an image that promotions use, and slides in the
// list of them.
import { useQuery } from 'convex/react';
import {
	ArrowLeftIcon,
	CircleCheckIcon,
	ExternalLinkIcon,
	ImageIcon,
	UploadIcon
} from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Badge } from '@/components/ui/badge';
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { editorHref, type StudioAsset } from '@/lib/studio';
import { cn } from '@/lib/utils';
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
	templateId,
	onInsert
}: {
	publisherId: Id<'publishers'>;
	/** The draft being edited, which an image's promotions name rather than link to. */
	templateId: Id<'templates'>;
	/** Puts the tag in the HTML; `select` is the part of it to leave selected (the alt text). */
	onInsert: (text: string, select: { from: number; to: number }) => void;
}) {
	const [open, setOpen] = useState(false);
	// The image whose promotions show. It's kept while they slide away, so they don't blank first.
	const [viewed, setViewed] = useState<StudioAsset | null>(null);
	const [viewing, setViewing] = useState(false);
	const back = useRef<HTMLButtonElement>(null);
	const cameFrom = useRef<HTMLButtonElement>(null);
	// Focus follows the slide. Without `preventScroll` the browser would jump there instead.
	function show(asset: StudioAsset, from: HTMLButtonElement) {
		cameFrom.current = from;
		flushSync(() => {
			setViewed(asset);
			setViewing(true);
		});
		back.current?.focus({ preventScroll: true });
	}
	function goBack() {
		flushSync(() => setViewing(false));
		cameFrom.current?.focus({ preventScroll: true });
	}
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
				if (isOpen) return;
				setViewing(false);
				setViewed(null);
				if (!pending.current) return;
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
				className="data-[side=right]:max-sm:w-[calc(100%-2rem)] sm:max-w-md"
				// After an Insert, focus goes to the code rather than back to the Images button.
				finalFocus={() => pending.current === null}
			>
				<TooltipProvider>
					<div className="min-h-0 flex-1 overflow-hidden">
						{/* The images, and one image's promotions beside them: the pair slides across. */}
						<div
							className={cn(
								'flex h-full w-[200%] transition-transform duration-300 ease-out motion-reduce:transition-none',
								viewing && '-translate-x-1/2 rtl:translate-x-1/2'
							)}
						>
							<div className="flex h-full w-1/2 flex-col gap-4" inert={viewing}>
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
												<li
													key={asset._id}
													className="flex items-center gap-3 rounded-lg border p-2"
												>
													<AssetImage asset={asset} className="size-12 shrink-0 rounded" />
													<div className="min-w-0 flex-1">
														<p className="truncate text-sm font-medium">{asset.name}</p>
														<p className="text-xs text-muted-foreground">
															{typeName(asset.contentType)} · {formatSize(asset.size)}
														</p>
													</div>
													{asset.inPromotion ? (
														<Tooltip>
															<TooltipTrigger
																render={
																	<Button
																		size="icon-sm"
																		variant="ghost"
																		aria-label={`Promotions using ${asset.name}`}
																		onClick={(event) => show(asset, event.currentTarget)}
																	/>
																}
															>
																<CircleCheckIcon className="text-emerald-600 dark:text-emerald-400" />
															</TooltipTrigger>
															<TooltipContent>Used in a promotion</TooltipContent>
														</Tooltip>
													) : null}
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
							</div>
							<div className="flex h-full w-1/2 flex-col gap-4" inert={!viewing}>
								{viewed ? (
									<>
										<div className="flex items-center gap-2 p-4 pe-14">
											<Button
												ref={back}
												size="icon-sm"
												variant="ghost"
												aria-label="Back to images"
												onClick={goBack}
											>
												<ArrowLeftIcon className="rtl:rotate-180" />
											</Button>
											<AssetImage asset={viewed} className="size-10 shrink-0 rounded" />
											<div className="min-w-0">
												<h3 className="truncate font-medium">{viewed.name}</h3>
												<p className="text-sm text-muted-foreground">Promotions using this image</p>
											</div>
										</div>
										<ImagePromotions assetId={viewed._id} templateId={templateId} />
									</>
								) : null}
							</div>
						</div>
					</div>
				</TooltipProvider>
				<Copied copied={copied} />
			</SheetContent>
		</Sheet>
	);
}

const whereText = {
	current: 'In the current version',
	draft: 'In the draft',
	earlier: 'Only in an earlier version or a test'
};

/** The promotions using an image, each opening in a tab of its own, so no edits here are lost. */
function ImagePromotions({
	assetId,
	templateId
}: {
	assetId: Id<'assets'>;
	templateId: Id<'templates'>;
}) {
	const promotions = useQuery(api.assets.promotions, { assetId });
	return (
		<div className="min-h-0 flex-1 scroll-py-10 overflow-y-auto px-4 pb-4 supports-[animation-timeline:scroll()]:scroll-fade">
			{promotions === undefined ? (
				<div className="grid gap-2" aria-busy="true">
					{[0, 1].map((i) => (
						<Skeleton key={i} className="h-14" />
					))}
				</div>
			) : promotions.length === 0 ? (
				<p className="text-sm text-muted-foreground">No promotion uses this image any more.</p>
			) : (
				<ul className="grid grid-cols-1 gap-2" aria-label="Promotions using this image">
					{promotions.map(({ _id, title, draftId, where }) => {
						const text = (
							<span className="min-w-0 flex-1">
								<span className="block truncate text-sm font-medium">{title}</span>
								<span className="block text-xs text-muted-foreground">{whereText[where]}</span>
							</span>
						);
						const className = 'flex items-center gap-3 rounded-lg border p-3';
						return (
							<li key={_id}>
								{draftId && draftId !== templateId ? (
									<Link
										href={editorHref(draftId)}
										target="_blank"
										className={cn(
											className,
											'outline-none hover:bg-accent/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50'
										)}
									>
										{text}
										<ExternalLinkIcon className="size-4 shrink-0 text-muted-foreground" />
										<span className="sr-only">Opens in a new tab</span>
									</Link>
								) : (
									<div className={className}>
										{text}
										{draftId ? <Badge variant="secondary">Open now</Badge> : null}
									</div>
								)}
							</li>
						);
					})}
				</ul>
			)}
		</div>
	);
}
