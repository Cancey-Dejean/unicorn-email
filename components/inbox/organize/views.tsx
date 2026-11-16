'use client';

// Saved views (issue 72, design 24 option 3): tabs after the folders, each a search with filters,
// and the small form that names the current one. A view's tab is current while the list shows
// exactly what it keeps.
import { useMutation } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { ConvexError } from 'convex/values';
import { BookmarkIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { api } from '@/convex/_generated/api';
import { isFiltered, sameView, type InboxView } from '@/lib/inbox';
import { cn } from '@/lib/utils';

export type SavedView = FunctionReturnType<typeof api.views.list>[number];

export const viewOf = (v: SavedView): InboxView => ({
	folder: v.folder,
	q: v.q,
	publisherId: v.publisherId,
	labelId: v.labelId,
	unread: v.unread
});

/** The saved view the list is showing, if any. */
export const currentView = (views: SavedView[] | undefined, view: InboxView) =>
	views?.find((v) => sameView(viewOf(v), view));

export function ViewTabs({
	views,
	view,
	onGo
}: {
	views: SavedView[];
	view: InboxView;
	onGo: (view: InboxView) => void;
}) {
	return views.map((v) => {
		const current = sameView(viewOf(v), view);
		return (
			<button
				key={v._id}
				type="button"
				aria-current={current ? 'page' : undefined}
				onClick={() => onGo(viewOf(v))}
				className={cn(
					'flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-sm whitespace-nowrap outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
					current && 'bg-muted font-medium'
				)}
			>
				<BookmarkIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
				{v.name}
			</button>
		);
	});
}

const refusals: Record<string, string> = {
	TOO_MANY: 'That’s as many views as you can keep. Remove one first.',
	INVALID_NAME: 'View names are up to 40 characters.',
	INVALID_SEARCH: 'That search is too long to keep.',
	NOT_FOUND: 'A filter in this view no longer exists. Clear it and try again.'
};

/** Names the current search and filters as a view. */
export function SaveView({
	view,
	suggested,
	open,
	onOpenChange,
	className,
	children
}: {
	view: InboxView;
	/** A starting name, from the search or filters. */
	suggested: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	className?: string;
	children: React.ReactNode;
}) {
	const create = useMutation(api.views.create);
	const [name, setName] = useState('');
	const [problem, setProblem] = useState<string | null>(null);
	const ready = isFiltered(view);
	return (
		<Popover
			open={open}
			onOpenChange={(next) => {
				onOpenChange(next);
				if (next) {
					setName(suggested);
					setProblem(null);
				}
			}}
		>
			<PopoverTrigger
				render={<Button variant="ghost" size="sm" className={cn('shrink-0', className)} />}
			>
				{children}
			</PopoverTrigger>
			<PopoverContent align="end" className="w-72">
				<form
					className="grid gap-2"
					onSubmit={async (event) => {
						event.preventDefault();
						if (!name.trim() || !ready) return;
						try {
							await create({
								name,
								folder: view.folder,
								q: view.q,
								publisherId: view.publisherId,
								labelId: view.labelId,
								unread: view.unread ? true : undefined
							});
							onOpenChange(false);
						} catch (error) {
							const code =
								error instanceof ConvexError ? (error.data as { code?: string }).code : undefined;
							setProblem((code && refusals[code]) ?? 'That didn’t work. Try again.');
						}
					}}
				>
					<label htmlFor="view-name" className="text-sm font-medium">
						Name this view
					</label>
					<Input
						id="view-name"
						value={name}
						maxLength={40}
						onChange={(event) => setName(event.target.value)}
					/>
					<p className="text-xs text-muted-foreground">
						{ready
							? 'It keeps this search and these filters, as a tab beside your folders.'
							: 'Search or pick a filter first: a view keeps what the list is showing.'}
					</p>
					{problem ? (
						<p role="alert" className="text-xs text-destructive">
							{problem}
						</p>
					) : null}
					<Button type="submit" size="sm" disabled={!name.trim() || !ready}>
						Save view
					</Button>
				</form>
			</PopoverContent>
		</Popover>
	);
}
