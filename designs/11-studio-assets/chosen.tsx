'use client';

// 11 Studio assets · CHOSEN: one Assets page with option 1's gallery and option 2's table as two
// views, and option 3's Images panel in the editor for quick upload and insert.
//
// The editor's panel is option 3 as built (`/design/11-studio-assets/option-3`); this file is the
// Assets page.
//
// Mobbin references (researched through the Mobbin MCP):
// - Customer.io — https://mobbin.com/screens/f8a82b31-ca38-43a9-8322-3613a8cf0a65
//   Taken: the image grid, and grid and list as two views behind small toggles by the search.
// - Klaviyo — https://mobbin.com/screens/98251bcc-6a0d-4585-8ac8-7a3f081f9c13
//   Taken: the table view: a small thumbnail, size and type, search, Upload.
// - Whop — https://mobbin.com/screens/80459def-95d4-4909-9e7b-8d47d7807147
//   Taken: each uploading file shown with its own progress.
import { LayoutGridIcon, ListIcon, SearchIcon, UploadIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { StudioShell } from '../06-studio-lists/parts/studio-shell';
import { AssetGrid } from './parts/asset-grid';
import { AssetTable } from './parts/asset-table';
import { allowedTypesText, useAssetLibrary } from './parts/assets';
import { Copied, Refusals } from './parts/upload-feedback';

type View = 'gallery' | 'table';

export default function ChosenAssets() {
	const library = useAssetLibrary();
	const [view, setView] = useState<View>('gallery');
	const [query, setQuery] = useState('');
	const assets = library.assets.filter((a) =>
		a.name.toLowerCase().includes(query.trim().toLowerCase())
	);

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
				<div className="flex flex-wrap items-center gap-3">
					<InputGroup className="max-w-xs">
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
					<p className="text-xs text-muted-foreground max-sm:order-last max-sm:w-full">
						Drop files here or use Upload: {allowedTypesText}.
					</p>
					<ToggleGroup
						size="sm"
						variant="outline"
						spacing={0}
						value={[view]}
						onValueChange={(next) =>
							(next[0] === 'gallery' || next[0] === 'table') && setView(next[0])
						}
						aria-label="View"
						className="ms-auto"
					>
						<ToggleGroupItem value="gallery" aria-label="Gallery">
							<LayoutGridIcon />
						</ToggleGroupItem>
						<ToggleGroupItem value="table" aria-label="Table">
							<ListIcon />
						</ToggleGroupItem>
					</ToggleGroup>
				</div>
				<Refusals library={library} />
				{view === 'gallery' ? (
					<AssetGrid library={library} assets={assets} />
				) : (
					<AssetTable library={library} assets={assets} />
				)}
			</div>
			<Copied library={library} />
		</StudioShell>
	);
}
