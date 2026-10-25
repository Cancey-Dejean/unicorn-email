'use client';

// 11 Studio assets · Option 2: Table
//
// The studio's Assets page as a table, like Promotions (06): a small thumbnail, the name, type,
// size, where it's used and when it was uploaded, with search. Copy <img> is the row's one
// visible action. Uploads show in a panel at the bottom right while they run.
//
// Mobbin references (researched through the Mobbin MCP):
// - Klaviyo — https://mobbin.com/screens/98251bcc-6a0d-4585-8ac8-7a3f081f9c13
//   Taken: one row per image with a small thumbnail, size and type columns, search, Upload.
// - Mailchimp — https://mobbin.com/screens/1080d4ea-52b4-478e-941f-9e021a06f695
//   Taken: the date and size under the name, newest first.
// - Proton Drive — https://mobbin.com/screens/12f6528d-e78a-4540-9087-784c0baa9172
//   Taken: a panel in the corner listing files as they upload, out of the table's way.
import { CopyIcon, SearchIcon, UploadIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { StudioShell } from '../06-studio-lists/parts/studio-shell';
import { AssetImage } from './parts/asset-image';
import { AssetMenu } from './parts/asset-menu';
import { allowedTypesText, formatSize, usedIn, useAssetLibrary } from './parts/assets';
import { Copied, Refusals, UploadRows } from './parts/upload-feedback';

export default function AssetTable() {
	const library = useAssetLibrary();
	const [query, setQuery] = useState('');
	const rows = library.assets.filter((a) =>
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
			<div className="grid gap-4 p-4 lg:p-6">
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
					<p className="text-xs text-muted-foreground">{allowedTypesText}</p>
				</div>
				<Refusals library={library} />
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
						{rows.map((asset) => (
							<TableRow key={asset.id}>
								<TableCell>
									<AssetImage asset={asset} className="size-10 rounded border" />
								</TableCell>
								<TableCell>
									<p className="font-medium">{asset.name}</p>
									<p className="text-xs text-muted-foreground">{asset.type}</p>
								</TableCell>
								<TableCell className="tabular-nums max-md:hidden">
									{formatSize(asset.size)}
								</TableCell>
								<TableCell className="text-muted-foreground max-lg:hidden">
									{usedIn(asset)}
								</TableCell>
								<TableCell className="text-muted-foreground max-sm:hidden">
									{asset.uploaded}
								</TableCell>
								<TableCell>
									<div className="flex justify-end gap-1">
										<Button variant="outline" size="sm" onClick={() => library.copyTag(asset)}>
											<CopyIcon />
											<span className="max-sm:sr-only">Copy &lt;img&gt;</span>
										</Button>
										<AssetMenu asset={asset} library={library} />
									</div>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</div>
			{library.uploads.length ? (
				<section
					aria-label="Uploads"
					className="fixed end-4 bottom-4 z-40 w-80 rounded-xl border bg-popover p-4 shadow-lg"
				>
					<h2 className="mb-3 text-sm font-medium">
						Uploading {library.uploads.length} {library.uploads.length === 1 ? 'file' : 'files'}
					</h2>
					<UploadRows library={library} />
				</section>
			) : null}
			<Copied library={library} />
		</StudioShell>
	);
}
