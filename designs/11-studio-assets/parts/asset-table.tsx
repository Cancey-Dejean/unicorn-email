'use client';

// The images as a table (option 2 and chosen): Copy <img> on every row; uploads run in a panel
// in the corner.
import { CopyIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { AssetImage } from './asset-image';
import { AssetMenu } from './asset-menu';
import { formatSize, usedIn, type AssetLibrary, type MockAsset } from './assets';
import { UploadRows } from './upload-feedback';

export function AssetTable({ library, assets }: { library: AssetLibrary; assets: MockAsset[] }) {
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
						<TableRow key={asset.id}>
							<TableCell>
								<AssetImage asset={asset} className="size-10 rounded border" />
							</TableCell>
							<TableCell>
								<p className="font-medium">{asset.name}</p>
								<p className="text-xs text-muted-foreground">{asset.type}</p>
							</TableCell>
							<TableCell className="tabular-nums max-md:hidden">{formatSize(asset.size)}</TableCell>
							<TableCell className="text-muted-foreground max-lg:hidden">{usedIn(asset)}</TableCell>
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
			{library.uploads.length ? (
				<section
					aria-label="Uploads"
					className="fixed end-4 bottom-4 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-xl border bg-popover p-4 shadow-lg"
				>
					<h2 className="mb-3 text-sm font-medium">
						Uploading {library.uploads.length} {library.uploads.length === 1 ? 'file' : 'files'}
					</h2>
					<UploadRows library={library} />
				</section>
			) : null}
		</>
	);
}
