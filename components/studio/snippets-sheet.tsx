'use client';

// The editor's Snippets sheet (issue 70, design 22: option 3's sheet). It lists the publisher's
// snippets with a preview, and Insert puts a copy at the cursor in the HTML. HTML selected in the
// code when it opens can be saved as a new snippet. Inserting copies, so changing or deleting a
// snippet never changes a promotion.
import { useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import { EllipsisIcon, PuzzleIcon } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { DraftFrame } from '@/components/studio/draft-frame';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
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
import { maxNameLength, maxSnippetLength } from '@/convex/lib/templateLimits';
import { rateLimitRefusal } from '@/lib/rate-limits';

const errors: Record<string, string> = {
	INVALID_NAME: 'Give it a name.',
	INVALID_HTML: 'The selection is empty or too long for a snippet.',
	TOO_MANY: 'You have as many snippets as a publisher can keep. Delete one first.'
};

const messageFor = (error: unknown) =>
	rateLimitRefusal(error) ??
	((error instanceof ConvexError && errors[(error.data as { code?: string }).code ?? '']) ||
		'Something went wrong. Try again.');

/** A snippet's HTML, small, styled with the promotion's own CSS. */
function SnippetThumb({ html, css, name }: { html: string; css: string; name: string }) {
	return (
		<div className="relative aspect-3/1 overflow-hidden rounded-md border bg-white">
			<div className="pointer-events-none absolute start-0 top-0 size-[200%] origin-top-left scale-50">
				<DraftFrame
					promotion={{ html, css }}
					title={`Preview of the ${name} snippet`}
					tabIndex={-1}
					aria-hidden="true"
				/>
			</div>
		</div>
	);
}

export function SnippetsSheet({
	publisherId,
	css,
	selectedHtml,
	onInsert
}: {
	publisherId: Id<'publishers'>;
	/** The promotion's CSS, so previews look as they will in it. */
	css: string;
	/** The HTML selected in the code, read when the sheet opens. */
	selectedHtml: () => string;
	onInsert: (html: string) => void;
}) {
	const [open, setOpen] = useState(false);
	const [selection, setSelection] = useState('');
	const [name, setName] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const [renaming, setRenaming] = useState<{ id: Id<'snippets'>; name: string } | null>(null);
	// The name field takes focus once, when Rename shows it.
	const focusOnMount = useCallback((input: HTMLInputElement | null) => input?.focus(), []);
	// An Insert waits for the sheet to finish closing, so the code can take focus.
	const pending = useRef<string | null>(null);
	const snippets = useQuery(api.snippets.list, open ? { publisherId } : 'skip');
	const create = useMutation(api.snippets.create);
	const rename = useMutation(api.snippets.rename);
	const remove = useMutation(api.snippets.remove);

	const save = async (event: React.FormEvent) => {
		event.preventDefault();
		if (saving) return;
		setSaving(true);
		try {
			await create({ publisherId, name, html: selection });
			setSelection('');
			setName('');
			setError(null);
		} catch (e) {
			setError(messageFor(e));
		} finally {
			setSaving(false);
		}
	};

	return (
		<Sheet
			open={open}
			onOpenChange={(next) => {
				if (next) {
					setSelection(selectedHtml().trim());
					setError(null);
				}
				setOpen(next);
			}}
			onOpenChangeComplete={(isOpen) => {
				if (isOpen || pending.current === null) return;
				onInsert(pending.current);
				pending.current = null;
			}}
		>
			<SheetTrigger
				render={<Button variant="outline" size="sm" className="bg-background" title="Snippets" />}
			>
				<PuzzleIcon />
				<span className="@max-4xl/bar:sr-only">Snippets</span>
			</SheetTrigger>
			<SheetContent
				side="right"
				className="sm:max-w-sm"
				// After an Insert, focus goes to the code rather than back to the Snippets button.
				finalFocus={() => pending.current === null}
			>
				<SheetHeader>
					<SheetTitle>Snippets</SheetTitle>
					<SheetDescription>
						Insert puts a copy at the cursor in the HTML. Select some HTML in the code first to save
						it as a snippet.
					</SheetDescription>
				</SheetHeader>
				<div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto px-4 pb-4">
					{selection ? (
						<form onSubmit={save} className="grid gap-3 rounded-lg border bg-muted/40 p-3">
							<p className="text-sm font-medium">Save the selected HTML</p>
							{selection.length > maxSnippetLength ? (
								<p className="text-sm text-destructive">
									That’s longer than a snippet can be. Select less.
								</p>
							) : (
								<SnippetThumb html={selection} css={css} name="selected" />
							)}
							<div className="grid gap-1.5">
								<Label htmlFor="snippet-name">Name</Label>
								<Input
									id="snippet-name"
									value={name}
									maxLength={maxNameLength}
									placeholder="e.g. Footer with address"
									onChange={(e) => setName(e.target.value)}
									aria-invalid={error ? true : undefined}
									aria-describedby={error ? 'snippet-error' : undefined}
								/>
							</div>
							{error ? (
								<p id="snippet-error" role="alert" className="text-sm text-destructive">
									{error}
								</p>
							) : null}
							<div className="flex justify-end gap-2">
								<Button type="button" size="sm" variant="ghost" onClick={() => setSelection('')}>
									Cancel
								</Button>
								<Button
									type="submit"
									size="sm"
									disabled={saving || !name.trim() || selection.length > maxSnippetLength}
								>
									Save snippet
								</Button>
							</div>
						</form>
					) : null}
					{error && !selection ? (
						<p role="alert" className="text-sm text-destructive">
							{error}
						</p>
					) : null}
					{snippets === undefined ? (
						<div className="grid gap-3" aria-busy="true">
							{[0, 1].map((i) => (
								<Skeleton key={i} className="h-24" />
							))}
						</div>
					) : snippets.length === 0 ? (
						<p className="text-sm text-muted-foreground">
							No snippets yet. Select a header, footer or button in the code, then open Snippets to
							save it.
						</p>
					) : (
						<ul className="grid gap-4" aria-label="Snippets">
							{snippets.map((snippet) => (
								<li key={snippet._id} className="grid gap-1.5">
									<SnippetThumb html={snippet.html} css={css} name={snippet.name} />
									{renaming?.id === snippet._id ? (
										<form
											className="flex items-center gap-1"
											onSubmit={(event) => {
												event.preventDefault();
												rename({ snippetId: snippet._id, name: renaming.name }).then(
													() => setRenaming(null),
													(e: unknown) => setError(messageFor(e))
												);
											}}
										>
											<Input
												aria-label="Snippet name"
												value={renaming.name}
												maxLength={maxNameLength}
												ref={focusOnMount}
												onChange={(e) => setRenaming({ id: snippet._id, name: e.target.value })}
												className="h-8"
											/>
											<Button type="submit" size="sm" disabled={!renaming.name.trim()}>
												Save
											</Button>
											<Button
												type="button"
												size="sm"
												variant="ghost"
												onClick={() => setRenaming(null)}
											>
												Cancel
											</Button>
										</form>
									) : (
										<div className="flex items-center gap-1">
											<span className="min-w-0 flex-1 truncate text-sm">{snippet.name}</span>
											<Button
												size="sm"
												variant="secondary"
												aria-label={`Insert ${snippet.name}`}
												onClick={() => {
													pending.current = snippet.html;
													setOpen(false);
												}}
											>
												Insert
											</Button>
											<DropdownMenu>
												<DropdownMenuTrigger
													render={
														<Button
															variant="ghost"
															size="icon-sm"
															aria-label={`Actions for ${snippet.name}`}
														/>
													}
												>
													<EllipsisIcon />
												</DropdownMenuTrigger>
												<DropdownMenuContent align="end">
													<DropdownMenuItem
														onClick={() => setRenaming({ id: snippet._id, name: snippet.name })}
													>
														Rename
													</DropdownMenuItem>
													<DropdownMenuItem
														variant="destructive"
														onClick={() =>
															remove({ snippetId: snippet._id }).catch((e: unknown) =>
																setError(messageFor(e))
															)
														}
													>
														Delete
													</DropdownMenuItem>
												</DropdownMenuContent>
											</DropdownMenu>
										</div>
									)}
								</li>
							))}
						</ul>
					)}
				</div>
			</SheetContent>
		</Sheet>
	);
}
