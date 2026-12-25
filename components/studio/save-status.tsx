// Autosave indicator from the chosen editor design (07). Announced politely, so screen readers
// hear a save without losing their place. A narrow bar shows the icon alone, to leave room.
import { CheckIcon, CircleAlertIcon } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import type { SaveStatus as Status } from './use-template-editor';

export function SaveStatus({ status }: { status: Status }) {
	return (
		<output className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap">
			{status.kind === 'saving' ? (
				<>
					<Spinner className="size-3.5" />
					<span className="text-muted-foreground @max-lg/bar:sr-only">Saving…</span>
				</>
			) : status.kind === 'saved' ? (
				<>
					<CheckIcon className="size-3.5 text-emerald-700 dark:text-emerald-400" />
					<span className="text-muted-foreground @max-lg/bar:sr-only">Saved</span>
				</>
			) : status.kind === 'conflict' ? (
				<>
					<CircleAlertIcon className="size-3.5 text-amber-700 dark:text-amber-400" />
					<span className="@max-lg/bar:sr-only">Not saved: edit conflict</span>
				</>
			) : status.kind === 'error' ? (
				<>
					<CircleAlertIcon className="size-3.5 text-destructive" />
					<span className="@max-lg/bar:sr-only">Not saved: trying again</span>
				</>
			) : (
				<>
					<CircleAlertIcon className="size-3.5 text-destructive" />
					<span className="@max-lg/bar:sr-only">Not saved</span>
				</>
			)}
		</output>
	);
}
