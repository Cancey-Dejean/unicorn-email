'use client';

// Pieces shared by the Assets page and the editor's Images panel (design 11): the image, its
// menu, uploading and refusals, and "Copied".
import { useMutation } from 'convex/react';
import { ConvexError } from 'convex/values';
import { CheckIcon, CircleAlertIcon, EllipsisIcon, UploadIcon, XIcon } from 'lucide-react';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { Progress } from '@/components/ui/progress';
import { api } from '@/convex/_generated/api';
import { allowedAssetTypes } from '@/convex/lib/assets';
import type { StudioAsset } from '@/lib/studio';
import { cn } from '@/lib/utils';
import type { AssetUploads } from './use-asset-uploads';

/** What Copy <img> tag pastes: alt is left empty for the designer to describe the image. */
export const imgTag = (asset: Pick<StudioAsset, 'url'>) => `<img src="${asset.url}" alt="">`;

export const formatSize = (bytes: number) =>
	bytes >= 1_000_000
		? `${(bytes / 1_000_000).toFixed(1)} MB`
		: `${Math.max(1, Math.round(bytes / 1000))} KB`;

export const typeName = (contentType: string) =>
	contentType.replace('image/', '').replace('jpeg', 'JPEG').toUpperCase().replace('WEBP', 'WebP');

/** Where it's used: "Published · used in 2 drafts or templates", or "Not used yet". */
export const usedInText = (asset: StudioAsset) =>
	[
		asset.published && 'Published',
		asset.usedIn &&
			`${asset.published ? 'used' : 'Used'} in ${asset.usedIn} ${asset.usedIn === 1 ? 'draft or template' : 'drafts or templates'}`
	]
		.filter(Boolean)
		.join(' · ') || 'Not used yet';

/** The image itself, fitted into its box. Decorative: its name is always shown beside it. */
export function AssetImage({ asset, className }: { asset: StudioAsset; className?: string }) {
	return (
		<div className={cn('relative overflow-hidden bg-muted', className)}>
			<Image
				src={asset.url}
				alt=""
				fill
				unoptimized
				sizes="20rem"
				className="object-contain p-[8%]"
			/>
		</div>
	);
}

/** "Copied …" for a moment after a copy. */
export function useCopy() {
	const [copied, setCopied] = useState<string | null>(null);
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	async function copy(text: string, what: string) {
		try {
			await navigator.clipboard.writeText(text);
			setCopied(`Copied ${what}`);
		} catch {
			setCopied('Couldn’t copy. Your browser blocked it.');
		}
		clearTimeout(timer.current);
		timer.current = setTimeout(() => setCopied(null), 1800);
	}
	return { copied, copy };
}

export function Copied({ copied }: { copied: string | null }) {
	return (
		<output className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center">
			{copied ? (
				<span className="flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1.5 text-sm text-background shadow">
					<CheckIcon className="size-4" />
					{copied}
				</span>
			) : null}
		</output>
	);
}

/**
 * Copy <img> tag, Copy URL and Delete. Delete asks first, and is disabled while a published
 * promotion shows the image: published promotions never change.
 */
export function AssetMenu({
	asset,
	copy
}: {
	asset: StudioAsset;
	copy: (text: string, what: string) => void;
}) {
	const remove = useMutation(api.assets.remove);
	const [confirming, setConfirming] = useState(false);
	const [error, setError] = useState<string | null>(null);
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
					<DropdownMenuItem onClick={() => copy(imgTag(asset), '<img> tag')}>
						Copy &lt;img&gt; tag
					</DropdownMenuItem>
					<DropdownMenuItem onClick={() => copy(asset.url, 'URL')}>Copy URL</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem
						variant="destructive"
						disabled={asset.published}
						onClick={() => setConfirming(true)}
						className="flex-col items-start gap-0"
					>
						Delete
						{asset.published ? (
							<span className="text-xs text-muted-foreground">A published promotion shows it</span>
						) : null}
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			<Dialog
				open={confirming}
				onOpenChange={(open) => {
					setConfirming(open);
					setError(null);
				}}
			>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Delete {asset.name}?</DialogTitle>
						<DialogDescription>
							{asset.usedIn
								? `${asset.usedIn} ${asset.usedIn === 1 ? 'template uses' : 'templates use'} it; they’ll show it as missing until you replace it.`
								: 'Nothing uses it.'}
						</DialogDescription>
					</DialogHeader>
					{error ? (
						<p role="alert" className="text-sm text-destructive">
							{error}
						</p>
					) : null}
					<DialogFooter showCloseButton>
						<Button
							variant="destructive"
							onClick={async () => {
								try {
									await remove({ assetId: asset._id });
									setConfirming(false);
								} catch (cause) {
									const inUse =
										cause instanceof ConvexError &&
										(cause.data as { code?: string }).code === 'IN_USE';
									setError(
										inUse
											? 'A promotion that shows it has just been published, so it has to stay.'
											: 'Couldn’t delete it. Check your connection and try again.'
									);
								}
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

/** Files that weren't uploaded, each with the reason. */
export function Refusals({ uploads }: { uploads: AssetUploads }) {
	const { refusals } = uploads;
	if (!refusals.length) return null;
	return (
		<Alert variant="destructive" role="alert">
			<CircleAlertIcon />
			<AlertTitle>
				{refusals.length === 1
					? `${refusals[0]!.name} wasn’t uploaded`
					: `${refusals.length} files weren’t uploaded`}
			</AlertTitle>
			<AlertDescription>
				<ul>
					{refusals.map((r, index) => (
						<li key={index}>
							{refusals.length > 1 ? `${r.name}: ` : ''}
							{r.reason}
						</li>
					))}
				</ul>
			</AlertDescription>
			<AlertAction>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label="Dismiss"
					onClick={uploads.dismissRefusals}
				>
					<XIcon />
				</Button>
			</AlertAction>
		</Alert>
	);
}

/** Each file on its way up, with its progress. */
export function UploadRows({ uploads }: { uploads: AssetUploads }) {
	if (!uploads.uploads.length) return null;
	return (
		<ul className="grid gap-2">
			{uploads.uploads.map((u) => (
				<li key={u.id} className="grid gap-1 text-sm">
					<div className="flex justify-between gap-2">
						<span className="truncate">{u.name}</span>
						<span className="text-muted-foreground tabular-nums">{Math.round(u.progress)}%</span>
					</div>
					<Progress value={u.progress} aria-label={`Uploading ${u.name}`} />
				</li>
			))}
		</ul>
	);
}

/** A hidden file picker and what opens it. */
export function useFilePicker(onFiles: (files: File[]) => void) {
	const input = useRef<HTMLInputElement>(null);
	const picker = (
		<input
			ref={input}
			type="file"
			multiple
			accept={allowedAssetTypes.join(',')}
			className="sr-only"
			tabIndex={-1}
			aria-hidden="true"
			onChange={(event) => {
				onFiles([...(event.target.files ?? [])]);
				event.target.value = '';
			}}
		/>
	);
	return { picker, open: () => input.current?.click() };
}

export function UploadButton({ onClick, className }: { onClick: () => void; className?: string }) {
	return (
		<Button size="sm" onClick={onClick} className={className}>
			<UploadIcon />
			Upload
		</Button>
	);
}

/** Props that make an element accept dropped files. */
export function dropTarget(onFiles: (files: File[]) => void) {
	return {
		onDragOver: (event: React.DragEvent) => {
			if (event.dataTransfer.types.includes('Files')) event.preventDefault();
		},
		onDrop: (event: React.DragEvent) => {
			if (!event.dataTransfer.files.length) return;
			event.preventDefault();
			onFiles([...event.dataTransfer.files]);
		}
	};
}
