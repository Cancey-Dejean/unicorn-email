// Autosave indicator. Announced politely so screen readers hear a save without losing focus.
import { CheckIcon, CircleAlertIcon } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import type { Editor } from './editor-state';

export function SaveStatus({ editor }: { editor: Editor }) {
	return (
		<output className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap">
			{editor.save === 'saving' ? (
				<>
					<Spinner className="size-3.5" />
					<span className="text-muted-foreground">Saving…</span>
				</>
			) : editor.save === 'saved' ? (
				<>
					<CheckIcon className="size-3.5 text-emerald-700 dark:text-emerald-400" />
					<span className="text-muted-foreground">Saved just now</span>
				</>
			) : editor.save === 'conflict' ? (
				<>
					<CircleAlertIcon className="size-3.5 text-amber-700 dark:text-amber-400" />
					<span>Not saved: edit conflict</span>
				</>
			) : (
				<>
					<CircleAlertIcon className="size-3.5 text-destructive" />
					<span>Not saved</span>
				</>
			)}
		</output>
	);
}
