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
import { StudioShell } from '../06-studio-lists/parts/studio-shell';
import { AssetGrid } from './parts/asset-grid';
import { allowedTypesText, useAssetLibrary } from './parts/assets';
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
				<AssetGrid library={library} assets={library.assets} />
			</div>
			<Copied library={library} />
		</StudioShell>
	);
}
