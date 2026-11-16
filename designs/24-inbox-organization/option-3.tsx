'use client';

// 24 Inbox organization · Option 3: Views beside the folders
//
// Saved searches become views: tabs after the four folders, each one a search with filters. A
// row of filters under the tabs (label, publisher, unread) narrows any folder, and Save as view
// keeps it. Every row ends in a menu with Label, Mute and the rest, each with its key; ? opens a
// shortcuts list you can search, and ⌘K opens commands.
//
// Mobbin references (researched through the Mobbin MCP):
// - Notion Mail — https://mobbin.com/screens/56b847ba-3585-4b1e-9c84-3bb70cd9797d
//   Taken: views kept alongside the inbox, with the filters that make each one as chips above the
//   list.
// - Pipedrive — https://mobbin.com/screens/9f7f7509-c104-4490-9995-46071e539830
//   Taken: Labels and Filters as two menus above the list, and a small form to name a new one.
// - Frame.io — https://mobbin.com/screens/7bf0c9af-dd42-4511-a35e-15e097df461b
//   Taken: a shortcuts list with a search field at the top.
import {
	ArchiveIcon,
	BookmarkIcon,
	ChevronDownIcon,
	MailOpenIcon,
	MoreHorizontalIcon,
	PlusIcon,
	SearchIcon,
	StarIcon,
	TagIcon,
	VolumeXIcon,
	XIcon
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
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
import { Toggle } from '@/components/ui/toggle';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { folders } from '@/designs/02-inbox/parts/inbox-state';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { MuteDialog } from './parts/mute-dialog';
import { OrgTable } from './parts/org-table';
import { useOrganizedInbox, type OrganizedInbox } from './parts/org-state';
import { Palette } from './parts/palette';
import { ReaderSheet } from './parts/reader-sheet';
import { Kbd, keysOf, ShortcutsDialog } from './parts/shortcuts';
import { searchFieldId, useInboxKeys } from './parts/use-inbox-keys';

type View = 'list' | 'filtered' | 'menu' | 'shortcuts';
type Filters = { label: string | null; publisher: string | null; unread: boolean };
const noFilters: Filters = { label: null, publisher: null, unread: false };

export default function ViewsBesideTheFolders() {
	const org = useOrganizedInbox();
	const keys = useInboxKeys(org);
	const [filters, setFilters] = useState<Filters>(noFilters);
	const [menuFor, setMenuFor] = useState<number | null>(null);
	const [view, setView] = useState<View>('list');
	const { inbox } = org;

	function show(next: View) {
		setView(next);
		keys.setHelp(next === 'shortcuts');
		setFilters(
			next === 'filtered' ? { label: 'gift-ideas', publisher: null, unread: false } : noFilters
		);
		setMenuFor(next === 'menu' ? 2 : null);
	}

	const filtering = filters.label !== null || filters.publisher !== null || filters.unread;
	const rows = org.rows.filter(
		(d) =>
			(!filters.label || org.labelsOf(d.id).some((l) => l.id === filters.label)) &&
			(!filters.publisher || d.publisher === filters.publisher) &&
			(!filters.unread || d.unread)
	);
	const publishers = [...new Set(inbox.items.map((d) => d.publisher))];
	const go = (fn: () => void) => {
		fn();
		setFilters(noFilters);
	};

	return (
		<>
			<Controls
				value={view}
				onChange={show}
				views={[
					{ value: 'list', label: 'Inbox' },
					{ value: 'filtered', label: 'Filtered' },
					{ value: 'menu', label: 'Row menu' },
					{ value: 'shortcuts', label: 'Shortcuts' }
				]}
			/>
			<InboxShell
				actions={
					<div className="relative hidden sm:block">
						<SearchIcon className="absolute start-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
						<Input
							id={searchFieldId}
							type="search"
							value={org.q}
							onChange={(event) => org.setQ(event.target.value)}
							className="h-8 w-56 ps-7"
							placeholder="Search"
							aria-label="Search inbox"
						/>
					</div>
				}
			>
				<nav
					aria-label="Folders and views"
					className="flex h-11 shrink-0 items-center gap-1 overflow-x-auto border-b px-3"
				>
					{folders.map((f) => (
						<TabButton
							key={f.value}
							current={org.place.kind === 'folder' && inbox.folder === f.value}
							onClick={() => go(() => org.goFolder(f.value))}
						>
							{f.label} <span className="text-muted-foreground">{inbox.count(f.value)}</span>
						</TabButton>
					))}
					<span className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden="true" />
					{org.searches.map((s) => (
						<TabButton
							key={s.id}
							current={org.place.kind === 'search' && org.place.id === s.id}
							onClick={() => go(() => org.go({ kind: 'search', id: s.id }))}
						>
							<BookmarkIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
							{s.name}
						</TabButton>
					))}
					<SaveView org={org} filters={filters} onSaved={() => setFilters(noFilters)}>
						<PlusIcon />
						Add view
					</SaveView>
				</nav>

				<div className="flex min-h-12 shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2">
					{inbox.checked.length ? (
						<>
							<span className="text-sm font-medium whitespace-nowrap">
								{inbox.checked.length} selected
							</span>
							<Button variant="outline" size="sm" onClick={() => keys.run('read')}>
								<MailOpenIcon />
								<span className="sr-only lg:not-sr-only">Mark read</span>
							</Button>
							<Button variant="outline" size="sm" onClick={() => keys.run('archive')}>
								<ArchiveIcon />
								<span className="sr-only lg:not-sr-only">Archive</span>
							</Button>
							<Button variant="outline" size="sm" onClick={() => keys.openPalette('label')}>
								<TagIcon />
								<span className="sr-only sm:not-sr-only">Label</span>
							</Button>
							<Button variant="outline" size="sm" onClick={() => keys.run('mute')}>
								<VolumeXIcon />
								<span className="sr-only sm:not-sr-only">Mute</span>
							</Button>
							<Button
								variant="ghost"
								size="sm"
								className="ms-auto"
								onClick={() => inbox.setChecked([])}
							>
								Clear
							</Button>
						</>
					) : (
						<>
							<DropdownMenu>
								<DropdownMenuTrigger render={<FilterButton on={filters.label !== null} />}>
									<TagIcon />
									{filters.label
										? `Label: ${org.labels.find((l) => l.id === filters.label)?.name}`
										: 'Label'}
									<ChevronDownIcon />
								</DropdownMenuTrigger>
								<DropdownMenuContent align="start" className="w-52">
									<DropdownMenuRadioGroup
										value={filters.label ?? ''}
										onValueChange={(value) => setFilters({ ...filters, label: value || null })}
									>
										<DropdownMenuRadioItem value="" closeOnClick>
											Any label
										</DropdownMenuRadioItem>
										{org.labels.map((l) => (
											<DropdownMenuRadioItem key={l.id} value={l.id} closeOnClick>
												<span className={cn('size-2 rounded-full', l.color)} aria-hidden="true" />
												{l.name}
											</DropdownMenuRadioItem>
										))}
									</DropdownMenuRadioGroup>
								</DropdownMenuContent>
							</DropdownMenu>
							<DropdownMenu>
								<DropdownMenuTrigger render={<FilterButton on={filters.publisher !== null} />}>
									{filters.publisher ?? 'Publisher'}
									<ChevronDownIcon />
								</DropdownMenuTrigger>
								<DropdownMenuContent align="start" className="w-56">
									<DropdownMenuRadioGroup
										value={filters.publisher ?? ''}
										onValueChange={(value) => setFilters({ ...filters, publisher: value || null })}
									>
										<DropdownMenuRadioItem value="" closeOnClick>
											Any publisher
										</DropdownMenuRadioItem>
										{publishers.map((p) => (
											<DropdownMenuRadioItem key={p} value={p} closeOnClick>
												<span className="flex-1">{p}</span>
												{org.muted.includes(p) ? (
													<span className="text-xs text-muted-foreground">Muted</span>
												) : null}
											</DropdownMenuRadioItem>
										))}
									</DropdownMenuRadioGroup>
								</DropdownMenuContent>
							</DropdownMenu>
							<Toggle
								variant="outline"
								size="sm"
								pressed={filters.unread}
								onPressedChange={(unread) => setFilters({ ...filters, unread })}
							>
								Unread
							</Toggle>
							{filtering ? (
								<>
									<Button variant="ghost" size="sm" onClick={() => setFilters(noFilters)}>
										<XIcon />
										Clear
									</Button>
									<SaveView
										org={org}
										filters={filters}
										onSaved={() => setFilters(noFilters)}
										className="ms-auto"
									>
										<BookmarkIcon />
										Save as view
									</SaveView>
								</>
							) : (
								<Button
									variant="ghost"
									size="sm"
									className="ms-auto"
									onClick={() => keys.setHelp(true)}
								>
									<span className="sr-only sm:not-sr-only">Shortcuts</span>
									<Kbd>?</Kbd>
								</Button>
							)}
						</>
					)}
				</div>

				<OrgTable
					org={org}
					rows={rows}
					empty={filtering || org.q ? 'Nothing matches these filters.' : 'Nothing here.'}
					rowEnd={(id) => {
						const delivery = inbox.items.find((d) => d.id === id)!;
						return (
							<DropdownMenu
								open={menuFor === id}
								onOpenChange={(open) => setMenuFor(open ? id : null)}
							>
								<DropdownMenuTrigger
									render={
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label={`More for ${delivery.title}`}
										/>
									}
								>
									<MoreHorizontalIcon />
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end" className="w-60">
									<DropdownMenuGroup>
										<DropdownMenuLabel className="truncate">{delivery.title}</DropdownMenuLabel>
										<DropdownMenuItem onClick={() => keys.openPalette('label', id)}>
											<TagIcon />
											Label…
											<DropdownMenuShortcut>{keysOf('label')}</DropdownMenuShortcut>
										</DropdownMenuItem>
										<DropdownMenuItem
											onClick={() => inbox.update([id], { unread: !delivery.unread })}
										>
											<MailOpenIcon />
											{delivery.unread ? 'Mark read' : 'Mark unread'}
											<DropdownMenuShortcut>{keysOf('read')}</DropdownMenuShortcut>
										</DropdownMenuItem>
										<DropdownMenuItem
											onClick={() => inbox.update([id], { archived: !delivery.archived })}
										>
											<ArchiveIcon />
											{delivery.archived ? 'Move to inbox' : 'Archive'}
											<DropdownMenuShortcut>{keysOf('archive')}</DropdownMenuShortcut>
										</DropdownMenuItem>
										<DropdownMenuItem onClick={() => inbox.toggle(id, 'favorite')}>
											<StarIcon />
											{delivery.favorite ? 'Remove from favorites' : 'Favorite'}
											<DropdownMenuShortcut>{keysOf('favorite')}</DropdownMenuShortcut>
										</DropdownMenuItem>
									</DropdownMenuGroup>
									<DropdownMenuSeparator />
									{org.muted.includes(delivery.publisher) ? (
										<DropdownMenuItem onClick={() => org.unmute(delivery.publisher)}>
											<VolumeXIcon />
											Unmute {delivery.publisher}
										</DropdownMenuItem>
									) : (
										<DropdownMenuItem onClick={() => keys.setMuting([delivery.publisher])}>
											<VolumeXIcon />
											Mute {delivery.publisher}…
											<DropdownMenuShortcut>{keysOf('mute')}</DropdownMenuShortcut>
										</DropdownMenuItem>
									)}
								</DropdownMenuContent>
							</DropdownMenu>
						);
					}}
				/>
			</InboxShell>
			<ReaderSheet org={org} />
			<Palette
				org={org}
				open={keys.palette}
				onOpenChange={keys.setPalette}
				targets={keys.targets()}
				page={keys.page}
				onPageChange={keys.setPage}
				run={keys.run}
			/>
			<ShortcutsDialog open={keys.help} onOpenChange={keys.setHelp} searchable />
			<MuteDialog
				publishers={keys.muting}
				onOpenChange={(open) => !open && keys.setMuting([])}
				onMute={() => {
					org.mute(keys.muting);
					inbox.setChecked([]);
				}}
			/>
		</>
	);
}

function TabButton({
	current,
	onClick,
	children
}: {
	current: boolean;
	onClick: () => void;
	children: React.ReactNode;
}) {
	return (
		<button
			type="button"
			aria-current={current ? 'page' : undefined}
			onClick={onClick}
			className={cn(
				'flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-sm whitespace-nowrap outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
				current && 'bg-muted font-medium'
			)}
		>
			{children}
		</button>
	);
}

function FilterButton({ on, ...props }: React.ComponentProps<typeof Button> & { on: boolean }) {
	return (
		<Button
			variant="outline"
			size="sm"
			className={cn(on && 'border-foreground/30 bg-muted')}
			{...props}
		/>
	);
}

/** Names the current search and filters as a view. */
function SaveView({
	org,
	filters,
	onSaved,
	className,
	children
}: {
	org: OrganizedInbox;
	filters: Filters;
	onSaved: () => void;
	className?: string;
	children: React.ReactNode;
}) {
	const [open, setOpen] = useState(false);
	const suggested =
		org.q ||
		[
			filters.label && org.labels.find((l) => l.id === filters.label)?.name,
			filters.publisher,
			filters.unread && 'unread'
		]
			.filter(Boolean)
			.join(', ');
	const [name, setName] = useState('');
	return (
		<Popover
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (next) setName(suggested);
			}}
		>
			<PopoverTrigger
				render={<Button variant="ghost" size="sm" className={cn('shrink-0', className)} />}
			>
				{children}
			</PopoverTrigger>
			<PopoverContent align="end" className="w-64">
				<form
					className="grid gap-2"
					onSubmit={(event) => {
						event.preventDefault();
						if (!name.trim()) return;
						org.saveSearch(name.trim(), {
							label: filters.label ?? undefined,
							publisher: filters.publisher ?? undefined,
							unread: filters.unread || undefined
						});
						setOpen(false);
						onSaved();
					}}
				>
					<label htmlFor="view-name" className="text-sm font-medium">
						Name this view
					</label>
					<Input id="view-name" value={name} onChange={(event) => setName(event.target.value)} />
					<p className="text-xs text-muted-foreground">
						{suggested
							? 'It appears beside your folders.'
							: 'Search or pick a filter first: a view keeps what the list is showing.'}
					</p>
					<Button type="submit" size="sm" disabled={!name.trim() || !suggested}>
						Save view
					</Button>
				</form>
			</PopoverContent>
		</Popover>
	);
}
