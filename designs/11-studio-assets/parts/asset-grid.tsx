'use client';

// The images as a grid (option 1 and chosen): uploads take their place at the front with their
// progress.
import { Progress } from '@/components/ui/progress';
import { AssetImage } from './asset-image';
import { AssetMenu } from './asset-menu';
import { formatSize, usedIn, type AssetLibrary, type MockAsset } from './assets';

export function AssetGrid({ library, assets }: { library: AssetLibrary; assets: MockAsset[] }) {
	return (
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
			{assets.map((asset) => (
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
	);
}
