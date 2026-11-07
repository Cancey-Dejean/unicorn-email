'use client';

// Revision history in a side sheet from the bar (07). Autosave keeps the working copy; a
// revision is kept when the designer saves a version with a note, starts or duplicates a
// template, or restores. Restoring makes a new revision, so nothing is ever lost.
import { usePaginatedQuery, useQuery } from 'convex/react';
import { HistoryIcon } from 'lucide-react';
import { useState } from 'react';
import { DraftFrame } from '@/components/studio/draft-frame';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { maxNoteLength } from '@/convex/lib/templateLimits';
import { formatReceived } from '@/lib/inbox';
import { cn } from '@/lib/utils';
import type { Outcome, TemplateEditor } from './use-template-editor';

/** Revisions to load at a time. Each holds a full copy of the source on the server. */
const pageSize = 50;

/** Why a save or restore from here didn't happen, in the designer's terms. */
const refusal: Record<Exclude<Outcome, 'saved'>, string> = {
	conflict: 'Someone else saved a newer version. Choose which to keep first.',
	blocked: 'The draft can’t be saved until the problem above the code is fixed.',
	failed: 'Couldn’t save. Check your connection and try again.'
};

function SaveVersion({ editor }: { editor: TemplateEditor }) {
	const [note, setNote] = useState('');
	const [pending, setPending] = useState(false);
	const [message, setMessage] = useState<string | null>(null);

	return (
		<form
			className="grid gap-2"
			onSubmit={async (event) => {
				event.preventDefault();
				if (!note.trim()) return;
				setPending(true);
				const outcome = await editor.saveVersion(note);
				setPending(false);
				if (outcome === 'saved') setNote('');
				setMessage(outcome === 'saved' ? 'Version saved.' : refusal[outcome]);
			}}
		>
			<Label htmlFor="version-note">Save this version</Label>
			<div className="flex gap-2">
				<Input
					id="version-note"
					placeholder="What changed, e.g. New headline"
					maxLength={maxNoteLength}
					value={note}
					onChange={(event) => setNote(event.target.value)}
				/>
				<Button type="submit" variant="secondary" disabled={pending || !note.trim()}>
					Save
				</Button>
			</div>
			<output className="block min-h-4 text-xs text-muted-foreground">{message}</output>
		</form>
	);
}

function RevisionPreview({
	revisionId,
	onClose,
	onRestore
}: {
	revisionId: Id<'templateRevisions'>;
	onClose: () => void;
	onRestore: () => void;
}) {
	const revision = useQuery(api.templates.revision, { revisionId });
	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="grid h-[min(48rem,calc(100svh-2rem))] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-3xl">
				<DialogHeader>
					<DialogTitle>{revision ? `Revision ${revision.number}` : 'Revision'}</DialogTitle>
					<DialogDescription>How the promotion looked when this was saved.</DialogDescription>
				</DialogHeader>
				<div className="min-h-0 overflow-hidden rounded-lg border">
					{revision ? (
						<DraftFrame promotion={revision} title={`Preview of revision ${revision.number}`} />
					) : (
						<Skeleton className="size-full rounded-none" />
					)}
				</div>
				<DialogFooter showCloseButton>
					<Button onClick={onRestore}>Restore this version</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export function HistorySheet({ editor }: { editor: TemplateEditor }) {
	const [open, setOpen] = useState(false);
	const { results, status, loadMore } = usePaginatedQuery(
		api.templates.history,
		open && editor.template ? { templateId: editor.template._id } : 'skip',
		{ initialNumItems: pageSize }
	);
	const history = status === 'LoadingFirstPage' ? undefined : results;
	const [previewing, setPreviewing] = useState<Id<'templateRevisions'> | null>(null);
	const [message, setMessage] = useState<string | null>(null);

	async function restore(revisionId: Id<'templateRevisions'>, number: number) {
		setPreviewing(null);
		setMessage(null);
		const outcome = await editor.restore(revisionId);
		setMessage(outcome === 'saved' ? `Restored revision ${number}.` : refusal[outcome]);
	}

	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger
				render={<Button variant="ghost" size="icon-sm" aria-label="Revision history" />}
			>
				<HistoryIcon />
			</SheetTrigger>
			<SheetContent side="left" className="gap-0">
				<SheetHeader>
					<SheetTitle>Revision history</SheetTitle>
					<SheetDescription>Every saved version is kept. Restore any of them.</SheetDescription>
				</SheetHeader>
				<div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] gap-4 px-4 pb-4">
					<SaveVersion editor={editor} />
					<div className="min-h-0 overflow-y-auto">
						{history === undefined ? (
							<div className="space-y-2" aria-busy="true">
								<Skeleton className="h-12" />
								<Skeleton className="h-12" />
							</div>
						) : (
							<ol className="space-y-1" aria-label="Revisions, newest first">
								{history.map((revision, index) => (
									<li
										key={revision._id}
										className={cn(
											'flex items-center gap-3 rounded-lg p-2 text-sm',
											index === 0 && 'bg-accent'
										)}
									>
										<div className="min-w-0 flex-1">
											<p className="truncate font-medium">{revision.note}</p>
											<p className="text-xs text-muted-foreground">
												Revision {revision.number} · {formatReceived(revision.createdAt)}
												{revision.authorName ? ` · ${revision.authorName}` : ''}
											</p>
										</div>
										{index === 0 ? (
											<span className="text-xs text-muted-foreground">Latest</span>
										) : (
											<>
												<Button
													variant="ghost"
													size="sm"
													aria-label={`Preview revision ${revision.number}`}
													onClick={() => setPreviewing(revision._id)}
												>
													Preview
												</Button>
												<Button
													variant="outline"
													size="sm"
													aria-label={`Restore revision ${revision.number}`}
													onClick={() => void restore(revision._id, revision.number)}
												>
													Restore
												</Button>
											</>
										)}
									</li>
								))}
							</ol>
						)}
						{status === 'CanLoadMore' || status === 'LoadingMore' ? (
							<Button
								variant="ghost"
								size="sm"
								className="mt-2 w-full"
								disabled={status === 'LoadingMore'}
								onClick={() => loadMore(pageSize)}
							>
								Show older revisions
							</Button>
						) : null}
					</div>
					<output className="block text-xs text-muted-foreground">
						{message ?? 'Restoring makes a new revision, so nothing is ever lost.'}
					</output>
				</div>
				{previewing ? (
					<RevisionPreview
						revisionId={previewing}
						onClose={() => setPreviewing(null)}
						onRestore={() => {
							const number = history?.find((r) => r._id === previewing)?.number ?? 0;
							void restore(previewing, number);
						}}
					/>
				) : null}
			</SheetContent>
		</Sheet>
	);
}
