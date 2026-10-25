'use client';

// What uploading shows, shared by the options: files on their way up, files the server refused
// with the reason, and a short "Copied" confirmation.
import { CircleAlertIcon, CheckIcon, XIcon } from 'lucide-react';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { AssetLibrary } from './assets';

export function Refusals({ library }: { library: AssetLibrary }) {
	if (!library.refusals.length) return null;
	return (
		<Alert variant="destructive" role="alert">
			<CircleAlertIcon />
			<AlertTitle>
				{library.refusals.length === 1
					? `${library.refusals[0]!.name} wasn’t uploaded`
					: `${library.refusals.length} files weren’t uploaded`}
			</AlertTitle>
			<AlertDescription>
				<ul>
					{library.refusals.map((r) => (
						<li key={r.name}>
							{library.refusals.length > 1 ? `${r.name}: ` : ''}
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
					onClick={library.dismissRefusals}
				>
					<XIcon />
				</Button>
			</AlertAction>
		</Alert>
	);
}

export function UploadRows({ library }: { library: AssetLibrary }) {
	return (
		<ul className="grid gap-2">
			{library.uploads.map((u) => (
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

export function Copied({ library }: { library: AssetLibrary }) {
	return (
		<output className="pointer-events-none fixed inset-x-0 bottom-16 z-50 flex justify-center">
			{library.copied ? (
				<span className="flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1.5 text-sm text-background shadow">
					<CheckIcon className="size-4" />
					Copied {library.copied}
				</span>
			) : null}
		</output>
	);
}
