'use client';

// 11 Studio assets · Option 1: Gallery
//
// The studio's Assets page as a grid of the images themselves, like the Templates gallery (06).
// Upload sits in the header; files can also be dropped anywhere on the page. Uploading files
// take their place at the front of the grid with their progress.
//
// Mobbin references (researched through the Mobbin MCP):
// - Customer.io — https://mobbin.com/screens/f8a82b31-ca38-43a9-8322-3613a8cf0a65
//   Taken: a grid of image cards with the name and size under each, Upload at the top right.
// - Squarespace — https://mobbin.com/screens/21d22a54-ab22-4f51-ab9c-a72e59c4f8f2
//   Taken: the "…" menu on each image holding the less common actions, Delete last.
// - Whop — https://mobbin.com/screens/80459def-95d4-4909-9e7b-8d47d7807147
//   Taken: each uploading file shown with its own progress.
import { UploadIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { StudioShell } from '../06-studio-lists/parts/studio-shell';
import { AssetImage } from './parts/asset-image';
import { AssetMenu } from './parts/asset-menu';
import { allowedTypesText, formatSize, usedIn, useAssetLibrary } from './parts/assets';
import { Copied, Refusals } from './parts/upload-feedback';

export default function AssetGallery() {
	const library = useAssetLibrary();
	return (
		<StudioShell
			title="Assets"
			actions={
				<Button size="sm" onClick={library.upload}>
					<UploadIcon />
					Upload
				</Button>
			}
		>
			<div
				className="grid gap-4 p-4 lg:p-6"
				onDragOver={(event) => event.preventDefault()}
				onDrop={(event) => {
					event.preventDefault();
					library.upload();
				}}
			>
				<p className="text-sm text-muted-foreground">
					Images for your promotions. Drop files anywhere here, or use Upload: {allowedTypesText}.
				</p>
				<Refusals library={library} />
				<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{library.uploads.map((u) => (
						<li key={u.id}>
							<div className="flex aspect-4/3 flex-col justify-end gap-2 rounded-md border border-dashed p-4">
								<Progress value={u.progress} aria-label={`Uploading ${u.name}`} />
							</div>
							<p className="mt-2 truncate text-sm font-medium">{u.name}</p>
							<p className="text-xs text-muted-foreground">Uploading…</p>
						</li>
					))}
					{library.assets.map((asset) => (
						<li key={asset.id}>
							<AssetImage asset={asset} className="aspect-4/3 rounded-md border" />
							<div className="mt-2 flex items-center gap-2">
								<div className="min-w-0 flex-1">
									<p className="truncate text-sm font-medium">{asset.name}</p>
									<p className="text-xs text-muted-foreground">
										{asset.type} · {formatSize(asset.size)} · {usedIn(asset)}
									</p>
								</div>
								<AssetMenu asset={asset} library={library} />
							</div>
						</li>
					))}
				</ul>
			</div>
			<Copied library={library} />
		</StudioShell>
	);
}
