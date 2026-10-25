'use client';

// The actions on one asset: copy its URL or an <img> tag, and delete. Deleting is refused while
// a published promotion shows the image, because published promotions never change.
import { EllipsisIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import type { AssetLibrary, MockAsset } from './assets';

export function AssetMenu({ asset, library }: { asset: MockAsset; library: AssetLibrary }) {
	const [confirming, setConfirming] = useState(false);
	const locked = asset.publishedIn > 0;
	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger
					render={
						<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${asset.name}`} />
					}
				>
					<EllipsisIcon />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="w-60">
					<DropdownMenuItem onClick={() => library.copyTag(asset)}>
						Copy &lt;img&gt; tag
					</DropdownMenuItem>
					<DropdownMenuItem onClick={() => library.copyUrl(asset)}>Copy URL</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem
						variant="destructive"
						disabled={locked}
						onClick={() => setConfirming(true)}
						className="flex-col items-start gap-0"
					>
						Delete
						{locked ? (
							<span className="text-xs text-muted-foreground">A published promotion shows it</span>
						) : null}
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			<Dialog open={confirming} onOpenChange={setConfirming}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Delete {asset.name}?</DialogTitle>
						<DialogDescription>
							{asset.draftsIn
								? `${asset.draftsIn} ${asset.draftsIn === 1 ? 'draft uses' : 'drafts use'} it; they’ll show it as missing until you replace it.`
								: 'No promotion uses it.'}
						</DialogDescription>
					</DialogHeader>
					<DialogFooter showCloseButton>
						<Button
							variant="destructive"
							onClick={() => {
								library.remove(asset.id);
								setConfirming(false);
							}}
						>
							Delete
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
