'use client';

// The inbox from the chosen design (02, table with bulk actions): folder tabs with counts, a
// full-width table with checkboxes and a bulk toolbar, and the promotion in a side sheet
// (`/inbox/[deliveryId]`). Search sits in the header and the publisher filter beside the tabs,
// as removable chips from the chosen search design (04). Folder, search and filter travel in the
// URL; the list lives in the inbox layout, so opening and closing the sheet keeps its place.
import { useMutation, usePaginatedQuery, useQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import {
	ArchiveIcon,
	ArchiveRestoreIcon,
	ChevronDownIcon,
	EyeOffIcon,
	MailOpenIcon,
	SearchIcon,
	StarIcon,
	XIcon
} from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { SiteHeader } from '@/components/site-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { VerifiedMark } from '@/components/verified-mark';
import { api } from '@/convex/_generated/api';
import { useIsMobile } from '@/hooks/use-mobile';
import {
	expandHref,
	folders,
	formatReceived,
	inboxHref,
	isFolder,
	paneHref,
	viewFrom,
	viewQuery,
	type InboxView
} from '@/lib/inbox';
import { cn } from '@/lib/utils';
import { EmptyInbox } from './empty-inbox';
import { readPosition, writePosition } from './list-position';
import { PublisherAvatar } from './publisher-avatar';
import { TestBadge } from './test-badge';
import { emptyFolder, noResults, SkeletonTable, StateMessage } from './states';

type Row = FunctionReturnType<typeof api.inbox.list>['page'][number];

/** The element that scrolls inside a `ScrollArea`. */
const viewportOf = (area: HTMLElement | null) =>
	area?.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? null;

const pageSize = 25;
/** `inbox.update` takes at most this many at once (`maxUpdate`). */
const batchSize = 100;

export function InboxList() {
	const view = viewFrom(useSearchParams());
	const query = viewQuery(view);
	const router = useRouter();
	// `/inbox/[deliveryId]` while the reading pane is open over the list.
	const openId = usePathname().match(/^\/inbox\/([^/]+)$/)?.[1] ?? null;
	const isMobile = useIsMobile();

	const counts = useQuery(api.inbox.counts);
	const following = useQuery(api.subscriptions.following);
	const update = useMutation(api.inbox.update);

	// Coming back from the immersive reader: load as many rows as were showing, so the same
	// place can be scrolled back to.
	const [returning] = useState(() => (typeof window === 'undefined' ? null : readPosition(query)));
	const initialNumItems = Math.max(pageSize, returning?.loaded ?? 0);
	const filters = { folder: view.folder, publisherId: view.publisherId };
	const listed = usePaginatedQuery(api.inbox.list, view.q ? 'skip' : filters, {
		initialNumItems
	});
	const searched = usePaginatedQuery(
		api.inbox.search,
		view.q ? { ...filters, text: view.q } : 'skip',
		{ initialNumItems }
	);
	const { results, status, loadMore } = view.q ? searched : listed;
	const rows = useStickyOpenRow(results, view.folder === 'unread' && !view.q ? openId : null);

	const area = useRef<HTMLDivElement>(null);
	const loaded = status !== 'LoadingFirstPage';
	// Back from a reader: scroll to where the list was and focus the row that opened it. Runs
	// when the first page arrives, when the reading pane closes, and each time Next shows this
	// list again (it keeps a page you leave mounted but hidden, and re-runs its effects on return).
	useEffect(() => {
		if (!loaded || openId) return;
		const position = readPosition(query);
		if (!position) return;
		const element = viewportOf(area.current);
		if (element && element.scrollTop === 0) element.scrollTop = position.scrollTop;
		if (!position.openedId) return;
		const opened = element?.querySelector<HTMLElement>(
			`[data-delivery-id="${position.openedId}"] [data-row-open]`
		);
		// When Next shows a kept list again it can briefly re-suspend it while the route settles,
		// dropping focus on the way. So for about half a second, put focus back on the row
		// whenever nothing else has it; never take it from something the reader chose.
		let frame = 0;
		let frames = 30;
		const hold = () => {
			const free = document.activeElement === null || document.activeElement === document.body;
			if (opened?.checkVisibility() && free) opened.focus({ preventScroll: true });
			if (frames-- > 0) frame = requestAnimationFrame(hold);
			// Done: forget the row, so a later visit doesn't move focus to it.
			else writePosition({ ...position, openedId: undefined });
		};
		hold();
		return () => cancelAnimationFrame(frame);
	}, [loaded, openId, query]);

	const remember = (openedId?: string) =>
		writePosition({
			query,
			scrollTop: viewportOf(area.current)?.scrollTop ?? 0,
			loaded: rows.length,
			openedId
		});

	// Selection belongs to one view: switching folder or filters clears it.
	const [selection, setSelection] = useState<{ query: string; ids: Row['_id'][] }>({
		query,
		ids: []
	});
	const checked = selection.query === query ? selection.ids : [];
	const setChecked = (ids: Row['_id'][]) => setSelection({ query, ids });
	const allChecked = rows.length > 0 && rows.every((row) => checked.includes(row._id));

	function navigate(next: InboxView, replace = false) {
		const href = inboxHref(next);
		if (replace) router.replace(href, { scroll: false });
		else router.push(href, { scroll: false });
	}

	// On phones a side sheet would cover the whole screen anyway, so a tap goes straight to the
	// full-screen reader. Wider screens open the sheet, with Expand leading to the same reader.
	function open(id: Row['_id']) {
		remember(id);
		router.push(isMobile ? expandHref(id, view) : paneHref(id, view), { scroll: false });
	}

	async function change(
		ids: Row['_id'][],
		flags: { read?: boolean; favorite?: boolean; archived?: boolean; hidden?: true }
	) {
		try {
			for (let i = 0; i < ids.length; i += batchSize) {
				await update({ deliveryIds: ids.slice(i, i + batchSize), ...flags });
			}
		} catch (error) {
			console.error('Could not update promotions', error);
		}
	}

	function bulk(flags: Parameters<typeof change>[1]) {
		void change(checked, flags);
		setChecked([]);
	}

	// Load the next page when the end of the list scrolls into view.
	const end = useRef<HTMLTableRowElement>(null);
	useEffect(() => {
		const target = end.current;
		if (!target || status !== 'CanLoadMore') return;
		const observer = new IntersectionObserver(
			(entries) => entries.some((entry) => entry.isIntersecting) && loadMore(pageSize),
			{ root: viewportOf(area.current), rootMargin: '200px' }
		);
		observer.observe(target);
		return () => observer.disconnect();
	}, [status, loadMore]);

	const filteredPublisher = following?.find((p) => p._id === view.publisherId);
	const filtered = Boolean(view.q || view.publisherId);

	return (
		<>
			<SiteHeader title="Inbox">
				<SearchField value={view.q} onChange={(q) => navigate({ ...view, q }, true)} />
			</SiteHeader>

			<div className="flex h-12 shrink-0 items-center gap-2 overflow-x-auto border-b px-4">
				{checked.length ? (
					<>
						<span className="text-sm font-medium whitespace-nowrap">{checked.length} selected</span>
						<Button variant="outline" size="sm" onClick={() => bulk({ read: true })}>
							<MailOpenIcon />
							<span className="sr-only sm:not-sr-only">Mark read</span>
						</Button>
						<Button variant="outline" size="sm" onClick={() => bulk({ favorite: true })}>
							<StarIcon />
							<span className="sr-only sm:not-sr-only">Favorite</span>
						</Button>
						{view.folder === 'archive' ? (
							<Button variant="outline" size="sm" onClick={() => bulk({ archived: false })}>
								<ArchiveRestoreIcon />
								<span className="sr-only sm:not-sr-only">Unarchive</span>
							</Button>
						) : (
							<Button variant="outline" size="sm" onClick={() => bulk({ archived: true })}>
								<ArchiveIcon />
								<span className="sr-only sm:not-sr-only">Archive</span>
							</Button>
						)}
						<Button variant="outline" size="sm" onClick={() => bulk({ hidden: true })}>
							<EyeOffIcon />
							<span className="sr-only sm:not-sr-only">Hide</span>
						</Button>
						<Button variant="ghost" size="sm" className="ms-auto" onClick={() => setChecked([])}>
							Clear
						</Button>
					</>
				) : (
					<>
						<Tabs
							value={view.folder}
							onValueChange={(value) => isFolder(value) && navigate({ ...view, folder: value })}
						>
							<TabsList aria-label="Folders">
								{folders.map((folder) => (
									<TabsTrigger key={folder.value} value={folder.value}>
										{folder.label}{' '}
										<span className="text-muted-foreground tabular-nums">
											{counts?.[folder.value] ?? ''}
										</span>
									</TabsTrigger>
								))}
							</TabsList>
						</Tabs>
						<div className="ms-auto flex items-center gap-1.5">
							{filteredPublisher ? (
								<Badge variant="secondary" className="h-8 gap-1.5 pe-1">
									From: {filteredPublisher.name}
									<Button
										variant="ghost"
										size="icon-sm"
										className="size-6"
										aria-label="Remove publisher filter"
										onClick={() => navigate({ ...view, publisherId: undefined })}
									>
										<XIcon />
									</Button>
								</Badge>
							) : following?.length ? (
								// Phones get the folders only, as the search field is hidden there too.
								<DropdownMenu>
									<DropdownMenuTrigger
										render={
											<Button
												variant="outline"
												size="sm"
												className="hidden border-dashed sm:inline-flex"
											/>
										}
									>
										Publisher <ChevronDownIcon />
									</DropdownMenuTrigger>
									<DropdownMenuContent align="end" className="w-56">
										{following.map((publisher) => (
											<DropdownMenuItem
												key={publisher._id}
												onClick={() => navigate({ ...view, publisherId: publisher._id })}
											>
												<PublisherAvatar name={publisher.name} className="size-5" />
												{publisher.name}
											</DropdownMenuItem>
										))}
									</DropdownMenuContent>
								</DropdownMenu>
							) : null}
						</div>
					</>
				)}
			</div>

			<ScrollArea ref={area} className="min-h-0 flex-1">
				{status === 'LoadingFirstPage' ? (
					<SkeletonTable />
				) : rows.length === 0 ? (
					filtered ? (
						<StateMessage words={noResults(view.q)}>
							<Button onClick={() => navigate({ folder: view.folder, q: '' })}>
								Clear search and filters
							</Button>
						</StateMessage>
					) : view.folder === 'inbox' ? (
						<EmptyInbox />
					) : (
						<StateMessage words={emptyFolder[view.folder]}>
							<Button onClick={() => navigate({ folder: 'inbox', q: '' })}>Back to Inbox</Button>
						</StateMessage>
					)
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="w-10 ps-4">
									<Checkbox
										checked={allChecked}
										onCheckedChange={(on) => setChecked(on ? rows.map((row) => row._id) : [])}
										aria-label="Select all"
									/>
								</TableHead>
								<TableHead className="hidden w-56 md:table-cell">Publisher</TableHead>
								<TableHead>Promotion</TableHead>
								<TableHead className="w-10">
									<span className="sr-only">Favorite</span>
								</TableHead>
								<TableHead className="hidden w-28 pe-4 text-end md:table-cell">Received</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{rows.map((row) => (
								<DeliveryRow
									key={row._id}
									row={row}
									checked={checked.includes(row._id)}
									onCheck={() =>
										setChecked(
											checked.includes(row._id)
												? checked.filter((id) => id !== row._id)
												: [...checked, row._id]
										)
									}
									onOpen={() => open(row._id)}
									onFavorite={() => void change([row._id], { favorite: !row.favorite })}
								/>
							))}
							{status === 'CanLoadMore' || status === 'LoadingMore' ? (
								<TableRow ref={end} className="hover:bg-transparent">
									<TableCell colSpan={5} className="h-12 text-center text-muted-foreground">
										{status === 'LoadingMore' ? 'Loading more…' : null}
									</TableCell>
								</TableRow>
							) : null}
						</TableBody>
					</Table>
				)}
			</ScrollArea>
		</>
	);
}

function DeliveryRow({
	row,
	checked,
	onCheck,
	onOpen,
	onFavorite
}: {
	row: Row;
	checked: boolean;
	onCheck: () => void;
	onOpen: () => void;
	onFavorite: () => void;
}) {
	const unread = !row.read;
	const received = formatReceived(row.receivedAt);
	return (
		<TableRow
			data-delivery-id={row._id}
			data-state={checked ? 'selected' : undefined}
			className="cursor-pointer"
			onClick={onOpen}
		>
			<TableCell className="ps-4" onClick={(event) => event.stopPropagation()}>
				<Checkbox checked={checked} onCheckedChange={onCheck} aria-label={`Select ${row.title}`} />
			</TableCell>
			<TableCell className="hidden md:table-cell">
				<span className="flex items-center gap-2">
					<PublisherAvatar name={row.publisherName} className="size-6" />
					<span className={cn('truncate', unread && 'font-semibold')}>{row.publisherName}</span>
					{row.publisherVerified ? <VerifiedMark className="-ms-1" /> : null}
				</span>
			</TableCell>
			<TableCell className="max-w-0">
				<button
					type="button"
					data-row-open
					className="flex w-full items-center gap-2 rounded-sm text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
					onClick={(event) => {
						event.stopPropagation();
						onOpen();
					}}
				>
					{unread ? (
						<>
							<span className="size-1.5 shrink-0 rounded-full bg-blue-600" />
							<span className="sr-only">Unread.</span>
						</>
					) : null}
					<span className="min-w-0 flex-1">
						{/* Below md the publisher and date move into this cell. */}
						<span className="flex items-center gap-1 text-xs text-muted-foreground md:hidden">
							<span className={cn('truncate', unread && 'font-semibold text-foreground')}>
								{row.publisherName}
							</span>
							{row.publisherVerified ? <VerifiedMark className="size-3.5" /> : null}
							<span className="ms-auto shrink-0">{received}</span>
						</span>
						<span className="block truncate">
							{row.test ? <TestBadge className="me-1.5" /> : null}
							<span className={cn(unread && 'font-semibold')}>{row.title}</span>
							{row.preheader ? (
								<span className="hidden text-muted-foreground md:inline"> — {row.preheader}</span>
							) : null}
						</span>
						<span className="block truncate text-muted-foreground md:hidden">{row.preheader}</span>
					</span>
				</button>
			</TableCell>
			<TableCell onClick={(event) => event.stopPropagation()}>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label={row.favorite ? 'Remove from favorites' : 'Add to favorites'}
					aria-pressed={row.favorite}
					onClick={onFavorite}
				>
					<StarIcon
						className={cn(
							row.favorite ? 'fill-amber-500 text-amber-500' : 'text-muted-foreground/50'
						)}
					/>
				</Button>
			</TableCell>
			<TableCell className="hidden pe-4 text-end text-muted-foreground md:table-cell">
				{received}
			</TableCell>
		</TableRow>
	);
}

/**
 * The header search. Typing updates the URL after a short pause, so the list follows and the
 * search survives reload and the trip to a reader and back.
 */
function SearchField({ value, onChange }: { value: string; onChange: (q: string) => void }) {
	const [draft, setDraft] = useState(value);
	const [synced, setSynced] = useState(value);
	// The URL changed from elsewhere (Clear search and filters): show that.
	if (value !== synced) {
		setSynced(value);
		if (value !== draft.trim()) setDraft(value);
	}

	const commit = useEffectEvent(onChange);
	useEffect(() => {
		const q = draft.trim();
		if (q === value) return;
		const timer = setTimeout(() => commit(q), 250);
		return () => clearTimeout(timer);
	}, [draft, value]);

	return (
		<div className="relative hidden sm:block">
			<SearchIcon className="absolute start-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
			<Input
				type="search"
				className="h-8 w-56 ps-7"
				placeholder="Search"
				aria-label="Search inbox"
				value={draft}
				onChange={(event) => setDraft(event.target.value)}
			/>
		</div>
	);
}

/**
 * Unread keeps the open promotion in its place after opening marks it read, until another one is
 * opened or the pane closes, so the list doesn't jump under the reader. Rows are newest first,
 * so the kept row goes back before the first older one.
 */
function useStickyOpenRow(results: Row[], openId: string | null): Row[] {
	const [kept, setKept] = useState<{ openId: string | null; row: Row | null }>({
		openId: null,
		row: null
	});
	const current = openId ? (results.find((row) => row._id === openId) ?? null) : null;
	if (kept.openId !== openId || (current !== null && current !== kept.row)) {
		setKept({ openId, row: current ?? (kept.openId === openId ? kept.row : null) });
	}
	if (!openId || current || kept.openId !== openId || !kept.row) return results;
	const row = { ...kept.row, read: true };
	const at = results.findIndex((other) => other.receivedAt < row.receivedAt);
	return at === -1 ? [...results, row] : [...results.slice(0, at), row, ...results.slice(at)];
}
