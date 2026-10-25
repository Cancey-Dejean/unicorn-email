'use client';

// The Assets page (design 11, chosen): the publisher's images as a gallery or a table, with
// search, Upload and dropping files on the page.
import { useQuery } from 'convex/react';
import { CopyIcon, ImageIcon, LayoutGridIcon, ListIcon, SearchIcon } from 'lucide-react';
import { useState } from 'react';
import { StateMessage } from '@/components/inbox/states';
import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { api } from '@/convex/_generated/api';
import { formatReceived } from '@/lib/inbox';
import type { StudioAsset } from '@/lib/studio';
import { useStudioPublisher } from '../lists/use-studio-publisher';
import {
	AssetImage,
	AssetMenu,
	Copied,
	dropTarget,
	formatSize,
	imgTag,
	Refusals,
	typeName,
	UploadButton,
	UploadRows,
	useCopy,
	useFilePicker,
	usedInText
} from './asset-parts';
import { allowedTypesText, useAssetUploads, type AssetUploads } from './use-asset-uploads';

type View = 'gallery' | 'table';
type Copy = (text: string, what: string) => void;

function Gallery({
	assets,
	uploads,
	copy
}: {
	assets: StudioAsset[];
	uploads: AssetUploads;
	copy: Copy;
}) {
	return (
		<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
			{uploads.uploads.map((u) => (
				<li key={u.id}>
					<div className="flex aspect-4/3 flex-col justify-end rounded-md border border-dashed p-4">
						<Progress value={u.progress} aria-label={`Uploading ${u.name}`} />
					</div>
					<p className="mt-2 truncate text-sm font-medium">{u.name}</p>
					<p className="text-xs text-muted-foreground">Uploading…</p>
				</li>
			))}
			{assets.map((asset) => (
				<li key={asset._id}>
					<AssetImage asset={asset} className="aspect-4/3 rounded-md border" />
					<div className="mt-2 flex items-center gap-2">
						<div className="min-w-0 flex-1">
							<p className="truncate text-sm font-medium">{asset.name}</p>
							<p className="truncate text-xs text-muted-foreground">
								{typeName(asset.contentType)} · {formatSize(asset.size)} · {usedInText(asset)}
							</p>
						</div>
						<AssetMenu asset={asset} copy={copy} />
					</div>
				</li>
			))}
		</ul>
	);
}

function AssetTable({
	assets,
	uploads,
	copy
}: {
	assets: StudioAsset[];
	uploads: AssetUploads;
	copy: Copy;
}) {
	return (
		<>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead className="w-16">
							<span className="sr-only">Image</span>
						</TableHead>
						<TableHead>Name</TableHead>
						<TableHead className="max-md:hidden">Size</TableHead>
						<TableHead className="max-lg:hidden">Used in</TableHead>
						<TableHead className="max-sm:hidden">Uploaded</TableHead>
						<TableHead>
							<span className="sr-only">Actions</span>
						</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{assets.map((asset) => (
						<TableRow key={asset._id}>
							<TableCell>
								<AssetImage asset={asset} className="size-10 rounded border" />
							</TableCell>
							<TableCell className="max-w-48">
								<p className="truncate font-medium">{asset.name}</p>
								<p className="text-xs text-muted-foreground">{typeName(asset.contentType)}</p>
							</TableCell>
							<TableCell className="tabular-nums max-md:hidden">{formatSize(asset.size)}</TableCell>
							<TableCell className="text-muted-foreground max-lg:hidden">
								{usedInText(asset)}
							</TableCell>
							<TableCell className="text-muted-foreground max-sm:hidden">
								{formatReceived(asset.createdAt)}
							</TableCell>
							<TableCell>
								<div className="flex justify-end gap-1">
									<Button
										variant="outline"
										size="sm"
										onClick={() => copy(imgTag(asset), '<img> tag')}
									>
										<CopyIcon />
										<span className="max-sm:sr-only">Copy &lt;img&gt;</span>
									</Button>
									<AssetMenu asset={asset} copy={copy} />
								</div>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
			{uploads.uploads.length ? (
				<section
					aria-label="Uploads"
					className="fixed end-4 bottom-4 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-xl border bg-popover p-4 shadow-lg"
				>
					<h2 className="mb-3 text-sm font-medium">
						Uploading {uploads.uploads.length} {uploads.uploads.length === 1 ? 'file' : 'files'}
					</h2>
					<UploadRows uploads={uploads} />
				</section>
			) : null}
		</>
	);
}

export function AssetLibrary() {
	const publisher = useStudioPublisher();
	const assets = useQuery(api.assets.list, publisher ? { publisherId: publisher._id } : 'skip');
	const uploads = useAssetUploads(publisher?._id);
	const { picker, open } = useFilePicker((files) => void uploads.uploadFiles(files));
	const { copied, copy } = useCopy();
	const [view, setView] = useState<View>('gallery');
	const [query, setQuery] = useState('');

	if (!publisher || assets === undefined) {
		return (
			<div
				className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 lg:p-6 xl:grid-cols-4"
				aria-busy="true"
			>
				{[0, 1, 2, 3].map((i) => (
					<Skeleton key={i} className="aspect-4/3" />
				))}
			</div>
		);
	}

	const shown = assets.filter((a) => a.name.toLowerCase().includes(query.trim().toLowerCase()));
	const empty = assets.length === 0 && uploads.uploads.length === 0;

	return (
		<div
			className="grid min-h-full content-start gap-4 p-4 lg:p-6"
			{...dropTarget((files) => void uploads.uploadFiles(files))}
		>
			{picker}
			<div className="flex flex-wrap items-center gap-3">
				<InputGroup className="max-w-xs max-sm:max-w-none max-sm:flex-1">
					<InputGroupAddon>
						<SearchIcon />
					</InputGroupAddon>
					<InputGroupInput
						placeholder="Search images"
						aria-label="Search images"
						value={query}
						onChange={(event) => setQuery(event.target.value)}
					/>
				</InputGroup>
				<p className="text-xs text-muted-foreground max-md:order-last max-md:w-full">
					Drop files here or use Upload: {allowedTypesText}.
				</p>
				<div className="ms-auto flex items-center gap-2">
					<ToggleGroup
						size="sm"
						variant="outline"
						spacing={0}
						value={[view]}
						onValueChange={(next) =>
							(next[0] === 'gallery' || next[0] === 'table') && setView(next[0])
						}
						aria-label="View"
					>
						<ToggleGroupItem value="gallery" aria-label="Gallery">
							<LayoutGridIcon />
						</ToggleGroupItem>
						<ToggleGroupItem value="table" aria-label="Table">
							<ListIcon />
						</ToggleGroupItem>
					</ToggleGroup>
					<UploadButton onClick={open} />
				</div>
			</div>
			<Refusals uploads={uploads} />
			{empty ? (
				<StateMessage
					className="h-auto rounded-lg border border-dashed py-10"
					words={{
						icon: ImageIcon,
						title: 'No images yet',
						description:
							'Upload the images your promotions use, then copy an <img> tag into the HTML.'
					}}
				/>
			) : view === 'gallery' ? (
				<Gallery assets={shown} uploads={uploads} copy={copy} />
			) : (
				<AssetTable assets={shown} uploads={uploads} copy={copy} />
			)}
			<Copied copied={copied} />
		</div>
	);
}
