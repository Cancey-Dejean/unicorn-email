'use client';

// Shown when someone else saved the same draft first (07). Nothing is overwritten silently:
// the designer compares, loads theirs, or keeps their own, which is then saved over theirs.
import { UsersIcon } from 'lucide-react';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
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
import { formatReceived } from '@/lib/inbox';
import type { Source, TemplateEditor, Theirs } from './use-template-editor';

function Side({ label, source }: { label: string; source: Source }) {
	return (
		<figure className="flex min-h-0 flex-col gap-2">
			<figcaption className="text-sm font-medium">{label}</figcaption>
			<div className="min-h-0 flex-1 overflow-hidden rounded-lg border">
				<PromotionFrame promotion={source} title={`Preview of ${label.toLowerCase()}`} />
			</div>
		</figure>
	);
}

export function ConflictBanner({ editor }: { editor: TemplateEditor }) {
	const [comparing, setComparing] = useState(false);
	if (editor.status.kind !== 'conflict' || !editor.draft) return null;
	const theirs: Theirs = editor.status.theirs;
	const who = theirs.updatedByName ?? 'Someone';
	const when = formatReceived(theirs.updatedAt);

	return (
		<Alert className="rounded-none border-x-0 border-t-0 bg-amber-50 dark:bg-amber-950/40">
			<UsersIcon />
			<AlertTitle>
				{who} saved a newer version ({when})
			</AlertTitle>
			<AlertDescription>
				Your changes are kept here but have not been saved. Choose which version to continue from.
			</AlertDescription>
			<AlertAction className="flex gap-2">
				<Button variant="ghost" size="sm" onClick={() => setComparing(true)}>
					Compare
				</Button>
				<Button variant="outline" size="sm" onClick={editor.loadTheirs}>
					Load theirs
				</Button>
				<Button size="sm" onClick={editor.keepMine}>
					Keep mine
				</Button>
			</AlertAction>

			<Dialog open={comparing} onOpenChange={setComparing}>
				<DialogContent className="grid h-[min(48rem,calc(100svh-2rem))] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-5xl">
					<DialogHeader>
						<DialogTitle>Compare versions</DialogTitle>
						<DialogDescription>
							Yours is what is in the editor now. Theirs was saved by {who}.
						</DialogDescription>
					</DialogHeader>
					<div className="grid min-h-0 gap-4 sm:grid-cols-2">
						<Side label="Your version" source={editor.draft} />
						<Side label="Their version" source={theirs} />
					</div>
					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => {
								editor.loadTheirs();
								setComparing(false);
							}}
						>
							Load theirs
						</Button>
						<Button
							onClick={() => {
								editor.keepMine();
								setComparing(false);
							}}
						>
							Keep mine
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</Alert>
	);
}
