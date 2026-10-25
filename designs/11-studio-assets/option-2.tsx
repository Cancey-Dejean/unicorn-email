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
import { SearchIcon, UploadIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { StudioShell } from '../06-studio-lists/parts/studio-shell';
import { AssetTable } from './parts/asset-table';
import { allowedTypesText, useAssetLibrary } from './parts/assets';
import { Copied, Refusals } from './parts/upload-feedback';

export default function AssetTableOption() {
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
				<AssetTable library={library} assets={rows} />
			</div>
			<Copied library={library} />
		</StudioShell>
	);
}
