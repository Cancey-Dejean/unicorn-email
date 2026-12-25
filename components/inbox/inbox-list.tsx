'use client';

// The inbox from the chosen design (02, table with bulk actions): folder tabs with counts, a
// full-width table with checkboxes and a bulk toolbar, and the promotion in a side sheet
// (`/inbox/[deliveryId]`). Search sits in the header. Organization (issue 72, design 24 option 3):
// saved views as tabs after the folders; Label, Publisher and Unread filters with Save as view;
// labels on rows; a menu at the end of each row; Label and Mute in the bulk toolbar; a key for
// every action, ? for the list and ⌘K for commands. Folder, search and filters travel in the URL;
// the list lives in the inbox layout, so opening and closing the sheet keeps its place.
import { useMutation, usePaginatedQuery, useQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import {
	ArchiveIcon,
	ArchiveRestoreIcon,
	BookmarkIcon,
	BookmarkXIcon,
	ChevronDownIcon,
	MailIcon,
	MailOpenIcon,
	MoreHorizontalIcon,
	PlusIcon,
	SearchIcon,
	StarIcon,
	TagIcon,
	Trash2Icon,
	Undo2Icon,
	Volume2Icon,
	RefreshCwIcon,
	VolumeXIcon,
	XIcon
} from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { SiteHeader } from '@/components/site-header';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuShortcut,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
import { Toggle } from '@/components/ui/toggle';
import { VerifiedMark } from '@/components/verified-mark';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { useIsMobile } from '@/hooks/use-mobile';
import {
	expandHref,
	filtersOf,
	folders,
	formatReceived,
	inboxHref,
	isFiltered,
	isFolder,
	paneHref,
	viewFrom,
	viewQuery,
	type InboxView
} from '@/lib/inbox';
import { cn } from '@/lib/utils';
import { EmptyInbox } from './empty-inbox';
import { EraseDialog, type Erasing } from './erase-dialog';
import { readPosition, writePosition } from './list-position';
import { LabelChip, LabelDot, LabelList, type Label } from './organize/labels';
import { forgetDeliveries, keepRows } from '@/lib/offline/store';
import { InstallApp } from './install-app';
import { useSynced } from './offline/sync';
import { MuteDialog, type Muting } from './organize/mute-dialog';
import { Palette, type PalettePage } from './organize/palette';
import {
	Kbd,
	keysOf,
	ShortcutsDialog,
	useShortcuts,
	type ShortcutAction
} from './organize/shortcuts';
import { currentView, SaveView, ViewTabs } from './organize/views';
import { PublisherAvatar } from './publisher-avatar';
import { TestBadge } from './test-badge';
import { emptyFolder, noResults, SkeletonTable, StateMessage } from './states';

type Row = FunctionReturnType<typeof api.inbox.list>['page'][number];
type Flags = { read?: boolean; favorite?: boolean; archived?: boolean; hidden?: boolean };

/** The element that scrolls inside a `ScrollArea`. */
const viewportOf = (area: HTMLElement | null) =>
	area?.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? null;

const pageSize = 25;
/** `inbox.update` and `labels.apply` take at most this many at once. */
const batchSize = 100;
const searchFieldId = 'inbox-search';

/** The row whose open button has focus, if any. */
function focusedRow(): Id<'inboxDeliveries'> | null {
	const row = document.activeElement?.closest<HTMLElement>('[data-delivery-id]');
	return (row?.dataset.deliveryId as Id<'inboxDeliveries'> | undefined) ?? null;
}

/** Moves focus to the next or previous row's open button, or the first one if none has it. */
function moveFocus(step: 1 | -1) {
	const buttons = [...document.querySelectorAll<HTMLElement>('[data-row-open]')].filter((b) =>
		b.checkVisibility()
	);
	const at = buttons.findIndex((b) => b === document.activeElement);
	const next = at === -1 ? 0 : Math.min(Math.max(at + step, 0), buttons.length - 1);
	buttons[next]?.focus();
	buttons[next]?.scrollIntoView({ block: 'nearest' });
}

export function InboxList() {
	const view = viewFrom(useSearchParams());
	const query = viewQuery(view);
	const router = useRouter();
	// `/inbox/[deliveryId]` while the reading pane is open over the list.
	const openId = usePathname().match(/^\/inbox\/([^/]+)$/)?.[1] ?? null;
	const isMobile = useIsMobile();

	const counts = useQuery(api.inbox.counts);
	const following = useQuery(api.subscriptions.following);
	const labels = useQuery(api.labels.list);
	const views = useQuery(api.views.list);
	const update = useMutation(api.inbox.update);
	const setMuted = useMutation(api.subscriptions.setMuted);
	const removeView = useMutation(api.views.remove);

	// Coming back from the immersive reader: load as many rows as were showing, so the same
	// place can be scrolled back to.
	const [returning] = useState(() => (typeof window === 'undefined' ? null : readPosition(query)));
	const initialNumItems = Math.max(pageSize, returning?.loaded ?? 0);
	const filters = filtersOf(view);
	const listed = usePaginatedQuery(api.inbox.list, view.q ? 'skip' : filters, {
		initialNumItems
	});
	const searched = usePaginatedQuery(
		api.inbox.search,
		view.q ? { ...filters, text: view.q } : 'skip',
		{ initialNumItems }
	);
	const { results, status, loadMore } = view.q ? searched : listed;
	const inDeleted = view.folder === 'deleted';
	const unreadOnly = view.folder === 'unread' || view.unread;
	const rows = useStickyOpenRow(results, unreadOnly && !view.q ? openId : null);
	const [synced, dismissSynced] = useSynced();
	// The latest copy of each row shown is kept on this device for the offline inbox (issue 73).
	const keepShown = useEffectEvent(() => {
		keepRows(results.filter((r) => !r.deleted)).catch((error: unknown) =>
			console.error('Could not keep rows offline', error)
		);
	});
	const shownRows = results
		.map((r) => `${r._id}:${+r.read}${+r.favorite}${+r.archived}${+r.deleted}:${r.title}`)
		.join(',');
	useEffect(() => keepShown(), [shownRows]);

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
		// Back from a reader, always: the loading rows are shorter than the list, so the browser may
		// have moved it up to fit them. Otherwise only a list at its top, not one scrolled since.
		if (element && (position.openedId || element.scrollTop === 0)) {
			element.scrollTop = position.scrollTop;
		}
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

	async function change(ids: Row['_id'][], flags: Flags) {
		try {
			for (let i = 0; i < ids.length; i += batchSize) {
				await update({ deliveryIds: ids.slice(i, i + batchSize), ...flags });
			}
			// A deleted promotion isn't kept to read offline.
			if (flags.hidden) await forgetDeliveries(ids);
		} catch (error) {
			console.error('Could not update promotions', error);
		}
	}

	function bulk(flags: Flags) {
		void change(checked, flags);
		setChecked([]);
	}

	// Organization: dialogs, and which promotions an action from the keyboard or palette is for.
	const [palette, setPalette] = useState(false);
	const [page, setPage] = useState<PalettePage>('root');
	const [help, setHelp] = useState(false);
	const [muting, setMuting] = useState<Muting[]>([]);
	/** Being asked about: deleting these permanently. */
	const [erasing, setErasing] = useState<Erasing[]>([]);
	const [labelling, setLabelling] = useState(false);
	// Save as view, in the filter row; Add view, beside the tabs.
	const [saving, setSaving] = useState(false);
	const [adding, setAdding] = useState(false);
	// The row focused when the palette opened: focus moves into the palette, so remember it.
	const [focused, setFocused] = useState<Row['_id'] | null>(null);

	const targets = (): Row['_id'][] => {
		if (checked.length) return checked;
		const row = (typeof document === 'undefined' ? null : focusedRow()) ?? focused;
		return row && rows.some((r) => r._id === row) ? [row] : [];
	};
	const rowsOf = (ids: Row['_id'][]) => rows.filter((r) => ids.includes(r._id));
	const labelsById = new Map((labels ?? []).map((l) => [l._id, l]));
	const muted = new Set(following?.filter((p) => p.muted).map((p) => p._id));
	const followed = new Set(following?.map((p) => p._id));
	const applied = (ids: Row['_id'][]) => (labelId: Id<'labels'>) =>
		ids.length > 0 && rowsOf(ids).every((r) => r.labelIds.includes(labelId));

	function openPalette(onPage: PalettePage = 'root', row?: Row['_id']) {
		setFocused(row ?? focusedRow());
		setPage(onPage);
		setPalette(true);
	}

	/** Who muting these promotions would mute: publishers followed and not muted yet. */
	function mutingFor(ids: Row['_id'][]): Muting[] {
		const found = new Map<Id<'publishers'>, string>();
		for (const r of rowsOf(ids)) {
			if (followed.has(r.publisherId) && !muted.has(r.publisherId))
				found.set(r.publisherId, r.publisherName);
		}
		return [...found].map(([_id, name]) => ({ _id, name }));
	}

	function run(action: ShortcutAction) {
		switch (action) {
			case 'next':
				return moveFocus(1);
			case 'previous':
				return moveFocus(-1);
			case 'search':
				return document.getElementById(searchFieldId)?.focus();
			case 'help':
				return setHelp(true);
			case 'palette':
				return openPalette();
			case 'select': {
				const row = focusedRow();
				if (row)
					setChecked(
						checked.includes(row) ? checked.filter((id) => id !== row) : [...checked, row]
					);
				return;
			}
		}
		const ids = targets();
		const chosen = rowsOf(ids);
		if (!chosen.length) return;
		// In Deleted, a promotion can't be archived, favorited or labelled.
		if (inDeleted && !['delete', 'erase', 'read', 'mute'].includes(action)) return;
		switch (action) {
			case 'delete':
				void change(ids, { hidden: !inDeleted });
				return setChecked([]);
			case 'erase':
				return setErasing(chosen.filter((r) => r.deleted));
			case 'archive':
				void change(ids, { archived: !chosen.every((r) => r.archived) });
				return setChecked([]);
			case 'favorite':
				return void change(ids, { favorite: !chosen.every((r) => r.favorite) });
			case 'read':
				return void change(ids, { read: chosen.some((r) => !r.read) });
			case 'label':
				return openPalette('label', ids.length === 1 ? ids[0] : undefined);
			case 'mute':
				return setMuting(mutingFor(ids));
		}
	}

	useShortcuts(
		{
			next: () => run('next'),
			previous: () => run('previous'),
			select: () => run('select'),
			archive: () => run('archive'),
			delete: () => run('delete'),
			favorite: () => run('favorite'),
			read: () => run('read'),
			label: () => run('label'),
			mute: () => run('mute'),
			search: () => run('search'),
			help: () => run('help'),
			palette: () => run('palette')
		},
		// The reading pane has its own actions.
		openId === null
	);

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
	const filteredLabel = view.labelId ? labelsById.get(view.labelId) : undefined;
	const filtered = isFiltered(view);
	const saved = currentView(views, view);
	const suggested =
		view.q ||
		[filteredLabel?.name, filteredPublisher?.name, view.unread && 'Unread']
			.filter(Boolean)
			.join(', ');
	const paletteTargets = palette ? targets() : [];
	const subject =
		paletteTargets.length > 1
			? `${paletteTargets.length} selected`
			: rowsOf(paletteTargets)[0]?.title;

	return (
		<>
			<SiteHeader title="Inbox">
				<SearchField value={view.q} onChange={(q) => navigate({ ...view, q }, true)} />
				<InstallApp />
			</SiteHeader>

			<nav
				aria-label="Folders and views"
				className="flex h-12 shrink-0 items-center gap-1 overflow-x-auto border-b px-4"
			>
				{/* On a saved view no folder is current, and a folder opens with no search or filters. */}
				<Tabs
					value={saved ? null : view.folder}
					onValueChange={(value) =>
						isFolder(value) &&
						navigate(saved ? { folder: value, q: '' } : { ...view, folder: value })
					}
				>
					<TabsList aria-label="Folders">
						{folders.map((folder) => (
							<TabsTrigger key={folder.value} value={folder.value}>
								{folder.label}{' '}
								{counts ? (
									// A circle for one digit, widening to a pill for more.
									<span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground/10 px-1.5 text-xs text-foreground tabular-nums">
										{counts[folder.value].toLocaleString('en-US')}
									</span>
								) : null}
							</TabsTrigger>
						))}
					</TabsList>
				</Tabs>
				{views?.length ? (
					<>
						<span className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden="true" />
						<ViewTabs views={views} view={view} onGo={(next) => navigate(next)} />
					</>
				) : null}
				<SaveView
					view={view}
					suggested={suggested}
					open={adding}
					onOpenChange={setAdding}
					className="hidden sm:inline-flex"
				>
					<PlusIcon />
					Add view
				</SaveView>
			</nav>

			{synced ? (
				<output className="flex shrink-0 items-center gap-3 border-b bg-emerald-50 px-4 py-2 text-sm text-emerald-950 dark:bg-emerald-950 dark:text-emerald-50">
					<RefreshCwIcon className="size-4 shrink-0" aria-hidden="true" />
					<span className="flex-1">
						Back online. {synced} {synced === 1 ? 'change' : 'changes'} synced.
					</span>
					<Button variant="ghost" size="icon-sm" aria-label="Dismiss" onClick={dismissSynced}>
						<XIcon />
					</Button>
				</output>
			) : null}

			<div className="flex min-h-12 shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2">
				{checked.length ? (
					<>
						<span className="text-sm font-medium whitespace-nowrap">{checked.length} selected</span>
						<Button variant="outline" size="sm" onClick={() => bulk({ read: true })}>
							<MailOpenIcon />
							<span className="sr-only lg:not-sr-only">Mark read</span>
						</Button>
						{inDeleted ? null : (
							<>
								<Button variant="outline" size="sm" onClick={() => bulk({ favorite: true })}>
									<StarIcon />
									<span className="sr-only lg:not-sr-only">Favorite</span>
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
								<Popover open={labelling} onOpenChange={setLabelling}>
									<PopoverTrigger render={<Button variant="outline" size="sm" />}>
										<TagIcon />
										<span className="sr-only sm:not-sr-only">Label</span>
									</PopoverTrigger>
									<PopoverContent align="start" className="w-64 p-0">
										<LabelList
											labels={labels ?? []}
											deliveryIds={checked}
											applied={applied(checked)}
											onDone={() => setLabelling(false)}
										/>
									</PopoverContent>
								</Popover>
								{mutingFor(checked).length ? (
									<Button variant="outline" size="sm" onClick={() => setMuting(mutingFor(checked))}>
										<VolumeXIcon />
										<span className="sr-only sm:not-sr-only">Mute</span>
									</Button>
								) : null}
							</>
						)}
						<Button variant="outline" size="sm" onClick={() => bulk({ hidden: !inDeleted })}>
							{inDeleted ? <Undo2Icon /> : <Trash2Icon />}
							<span className="sr-only sm:not-sr-only">{inDeleted ? 'Restore' : 'Delete'}</span>
						</Button>
						{inDeleted ? (
							<Button
								variant="destructive"
								size="sm"
								onClick={() => setErasing(rowsOf(checked).filter((r) => r.deleted))}
							>
								<Trash2Icon />
								<span className="sr-only sm:not-sr-only">Delete permanently</span>
							</Button>
						) : null}
						<Button variant="ghost" size="sm" className="ms-auto" onClick={() => setChecked([])}>
							Clear
						</Button>
					</>
				) : (
					<>
						{labels?.length ? (
							<DropdownMenu>
								<DropdownMenuTrigger render={<FilterButton on={filteredLabel !== undefined} />}>
									{filteredLabel ? <LabelDot color={filteredLabel.color} /> : <TagIcon />}
									{filteredLabel ? `Label: ${filteredLabel.name}` : 'Label'}
									<ChevronDownIcon />
								</DropdownMenuTrigger>
								<DropdownMenuContent align="start" className="w-56">
									<DropdownMenuRadioGroup
										value={view.labelId ?? ''}
										onValueChange={(value) =>
											navigate({ ...view, labelId: (value as Id<'labels'>) || undefined })
										}
									>
										<DropdownMenuRadioItem value="" closeOnClick>
											Any label
										</DropdownMenuRadioItem>
										{labels.map((l) => (
											<DropdownMenuRadioItem key={l._id} value={l._id} closeOnClick>
												<LabelDot color={l.color} />
												<span className="truncate">{l.name}</span>
											</DropdownMenuRadioItem>
										))}
									</DropdownMenuRadioGroup>
								</DropdownMenuContent>
							</DropdownMenu>
						) : null}
						{following?.length ? (
							<DropdownMenu>
								<DropdownMenuTrigger render={<FilterButton on={filteredPublisher !== undefined} />}>
									{filteredPublisher ? `From: ${filteredPublisher.name}` : 'Publisher'}
									<ChevronDownIcon />
								</DropdownMenuTrigger>
								<DropdownMenuContent align="start" className="w-60">
									<DropdownMenuRadioGroup
										value={view.publisherId ?? ''}
										onValueChange={(value) =>
											navigate({ ...view, publisherId: (value as Id<'publishers'>) || undefined })
										}
									>
										<DropdownMenuRadioItem value="" closeOnClick>
											Any publisher
										</DropdownMenuRadioItem>
										{following.map((publisher) => (
											<DropdownMenuRadioItem key={publisher._id} value={publisher._id} closeOnClick>
												<PublisherAvatar name={publisher.name} className="size-5" />
												<span className="flex-1 truncate">{publisher.name}</span>
												{publisher.muted ? (
													<span className="text-xs text-muted-foreground">Muted</span>
												) : null}
											</DropdownMenuRadioItem>
										))}
									</DropdownMenuRadioGroup>
								</DropdownMenuContent>
							</DropdownMenu>
						) : null}
						{view.folder !== 'unread' ? (
							<Toggle
								variant="outline"
								size="sm"
								pressed={Boolean(view.unread)}
								onPressedChange={(unread) => navigate({ ...view, unread: unread || undefined })}
							>
								Unread
							</Toggle>
						) : null}
						{filtered ? (
							<Button
								variant="ghost"
								size="sm"
								onClick={() => navigate({ folder: view.folder, q: '' })}
							>
								<XIcon />
								Clear
							</Button>
						) : null}
						<div className="ms-auto flex items-center gap-1">
							{saved ? (
								<Button
									variant="ghost"
									size="sm"
									onClick={() => void removeView({ viewId: saved._id })}
								>
									<BookmarkXIcon />
									Remove view
								</Button>
							) : filtered ? (
								<SaveView view={view} suggested={suggested} open={saving} onOpenChange={setSaving}>
									<BookmarkIcon />
									Save as view
								</SaveView>
							) : null}
							<Button
								variant="ghost"
								size="sm"
								className="hidden sm:inline-flex"
								onClick={() => setHelp(true)}
							>
								Shortcuts
								<Kbd>?</Kbd>
							</Button>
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
								<TableHead className="hidden w-28 text-end md:table-cell">Received</TableHead>
								<TableHead className="w-10 pe-4">
									<span className="sr-only">More</span>
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{rows.map((row) => (
								<DeliveryRow
									key={row._id}
									row={row}
									labels={row.labelIds
										.map((id) => labelsById.get(id))
										.filter((l) => l !== undefined)}
									muted={muted.has(row.publisherId)}
									followed={followed.has(row.publisherId)}
									checked={checked.includes(row._id)}
									onCheck={() =>
										setChecked(
											checked.includes(row._id)
												? checked.filter((id) => id !== row._id)
												: [...checked, row._id]
										)
									}
									onOpen={() => open(row._id)}
									onChange={(flags) => void change([row._id], flags)}
									onErase={() => setErasing([row])}
									onLabel={() => openPalette('label', row._id)}
									onMute={() => setMuting([{ _id: row.publisherId, name: row.publisherName }])}
									onUnmute={() => void setMuted({ publisherId: row.publisherId, muted: false })}
								/>
							))}
							{status === 'CanLoadMore' || status === 'LoadingMore' ? (
								<TableRow ref={end} className="hover:bg-transparent">
									<TableCell colSpan={6} className="h-12 text-center text-muted-foreground">
										{status === 'LoadingMore' ? 'Loading more…' : null}
									</TableCell>
								</TableRow>
							) : null}
						</TableBody>
					</Table>
				)}
			</ScrollArea>

			<Palette
				open={palette}
				onOpenChange={setPalette}
				page={page}
				onPageChange={setPage}
				view={view}
				labels={labels ?? []}
				views={views ?? []}
				targets={paletteTargets}
				subject={subject}
				applied={applied(paletteTargets)}
				run={run}
				go={(next) => navigate(next)}
				onSaveSearch={() => setSaving(true)}
			/>
			<ShortcutsDialog open={help} onOpenChange={setHelp} />
			<EraseDialog
				promotions={erasing}
				onClose={() => setErasing([])}
				onErased={() => setChecked([])}
			/>
			<MuteDialog
				publishers={muting}
				onOpenChange={(isOpen) => {
					if (isOpen) return;
					setMuting([]);
					setChecked([]);
				}}
			/>
		</>
	);
}

function FilterButton({
	on,
	className,
	...props
}: React.ComponentProps<typeof Button> & { on: boolean }) {
	return (
		<Button
			variant="outline"
			size="sm"
			className={cn(on ? 'border-foreground/30 bg-muted' : 'border-dashed', className)}
			{...props}
		/>
	);
}

function DeliveryRow({
	row,
	labels,
	muted,
	followed,
	checked,
	onCheck,
	onOpen,
	onChange,
	onErase,
	onLabel,
	onMute,
	onUnmute
}: {
	row: Row;
	labels: Label[];
	muted: boolean;
	followed: boolean;
	checked: boolean;
	onCheck: () => void;
	onOpen: () => void;
	onChange: (flags: Flags) => void;
	onErase: () => void;
	onLabel: () => void;
	onMute: () => void;
	onUnmute: () => void;
}) {
	const unread = !row.read;
	const received = formatReceived(row.receivedAt);
	return (
		<TableRow
			data-delivery-id={row._id}
			data-state={checked ? 'selected' : undefined}
			className="cursor-pointer focus-within:bg-muted/50"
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
					{muted ? (
						<span className="inline-flex shrink-0 items-center gap-0.5 text-xs text-muted-foreground">
							<VolumeXIcon className="size-3" aria-hidden="true" />
							Muted
						</span>
					) : null}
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
								<span className="hidden text-muted-foreground lg:inline"> — {row.preheader}</span>
							) : null}
						</span>
						<span className="block truncate text-muted-foreground md:hidden">{row.preheader}</span>
					</span>
					{labels.length ? (
						<span className="flex max-w-[45%] shrink-0 gap-1 overflow-hidden">
							<span className="sr-only">Labels:</span>
							{labels.map((label) => (
								<LabelChip key={label._id} label={label} />
							))}
						</span>
					) : null}
				</button>
			</TableCell>
			<TableCell onClick={(event) => event.stopPropagation()}>
				{row.deleted ? null : (
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label={row.favorite ? 'Remove from favorites' : 'Add to favorites'}
						aria-pressed={row.favorite}
						onClick={() => onChange({ favorite: !row.favorite })}
					>
						<StarIcon
							className={cn(
								row.favorite ? 'fill-amber-500 text-amber-500' : 'text-muted-foreground/50'
							)}
						/>
					</Button>
				)}
			</TableCell>
			<TableCell className="hidden text-end text-muted-foreground md:table-cell">
				{received}
			</TableCell>
			<TableCell className="pe-4" onClick={(event) => event.stopPropagation()}>
				<DropdownMenu>
					<DropdownMenuTrigger
						render={<Button variant="ghost" size="icon-sm" aria-label={`More for ${row.title}`} />}
					>
						<MoreHorizontalIcon />
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end" className="w-64">
						<DropdownMenuGroup>
							<DropdownMenuLabel className="truncate">{row.title}</DropdownMenuLabel>
							{row.deleted ? null : (
								<DropdownMenuItem onClick={onLabel}>
									<TagIcon />
									Label…
									<DropdownMenuShortcut>{keysOf('label')}</DropdownMenuShortcut>
								</DropdownMenuItem>
							)}
							<DropdownMenuItem onClick={() => onChange({ read: unread })}>
								{unread ? <MailOpenIcon /> : <MailIcon />}
								{unread ? 'Mark read' : 'Mark unread'}
								<DropdownMenuShortcut>{keysOf('read')}</DropdownMenuShortcut>
							</DropdownMenuItem>
							{row.deleted ? null : (
								<>
									<DropdownMenuItem onClick={() => onChange({ archived: !row.archived })}>
										{row.archived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
										{row.archived ? 'Move to Inbox' : 'Archive'}
										<DropdownMenuShortcut>{keysOf('archive')}</DropdownMenuShortcut>
									</DropdownMenuItem>
									<DropdownMenuItem onClick={() => onChange({ favorite: !row.favorite })}>
										<StarIcon />
										{row.favorite ? 'Remove from favorites' : 'Favorite'}
										<DropdownMenuShortcut>{keysOf('favorite')}</DropdownMenuShortcut>
									</DropdownMenuItem>
								</>
							)}
							<DropdownMenuItem onClick={() => onChange({ hidden: !row.deleted })}>
								{row.deleted ? <Undo2Icon /> : <Trash2Icon />}
								{row.deleted ? 'Restore' : 'Delete'}
								<DropdownMenuShortcut>{keysOf('delete')}</DropdownMenuShortcut>
							</DropdownMenuItem>
							{row.deleted ? (
								<DropdownMenuItem variant="destructive" onClick={onErase}>
									<Trash2Icon />
									Delete permanently…
								</DropdownMenuItem>
							) : null}
						</DropdownMenuGroup>
						{followed ? (
							<>
								<DropdownMenuSeparator />
								{muted ? (
									<DropdownMenuItem onClick={onUnmute}>
										<Volume2Icon />
										Unmute {row.publisherName}
									</DropdownMenuItem>
								) : (
									<DropdownMenuItem onClick={onMute}>
										<VolumeXIcon />
										<span className="truncate">Mute {row.publisherName}…</span>
										<DropdownMenuShortcut>{keysOf('mute')}</DropdownMenuShortcut>
									</DropdownMenuItem>
								)}
							</>
						) : null}
					</DropdownMenuContent>
				</DropdownMenu>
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
				id={searchFieldId}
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
