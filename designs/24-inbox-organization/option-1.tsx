'use client';

// 24 Inbox organization · Option 1: Labels down the left
//
// The inbox gains a column on the left: the four folders, your labels with how many are in each
// and New label, then your saved searches with Save this search. Selecting promotions adds Label
// and Mute to the bulk toolbar. Every action has a key; ? lists them and ⌘K opens commands.
//
// Mobbin references (researched through the Mobbin MCP):
// - Cloaked — https://mobbin.com/screens/be1d5c4b-2c3a-4173-b04d-5aa37f46609c
//   Taken: a second column inside the app with the mailboxes, then categories under their own
//   heading with a plus to add one.
// - Proton — https://mobbin.com/screens/c4463e29-f21c-414f-9bc6-ff781741d52d
//   Taken: Label as from the bulk toolbar, a list with a filter field and a tick per label.
// - Zendesk — https://mobbin.com/screens/f679b815-490f-4349-a70b-36c23bb89a18
//   Taken: the shortcuts dialog in two columns, grouped by where they work, keys as chips.
import {
	ArchiveIcon,
	BookmarkIcon,
	ChevronDownIcon,
	InboxIcon,
	KeyboardIcon,
	MailOpenIcon,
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
	DropdownMenuItem,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { folders } from '@/designs/02-inbox/parts/inbox-state';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { LabelList } from './parts/label-picker';
import { MuteDialog } from './parts/mute-dialog';
import { OrgTable } from './parts/org-table';
import { placeTitle, useOrganizedInbox, type OrganizedInbox } from './parts/org-state';
import { Palette } from './parts/palette';
import { ReaderSheet } from './parts/reader-sheet';
import { Kbd, ShortcutsDialog } from './parts/shortcuts';
import { searchFieldId, useInboxKeys } from './parts/use-inbox-keys';

type View = 'list' | 'label' | 'mute' | 'shortcuts';

export default function LabelsDownTheLeft() {
	const org = useOrganizedInbox();
	const keys = useInboxKeys(org);
	const [labelOpen, setLabelOpen] = useState(false);
	const [view, setView] = useState<View>('list');
	const { inbox } = org;

	function show(next: View) {
		setView(next);
		setLabelOpen(false);
		keys.setHelp(next === 'shortcuts');
		keys.setMuting(next === 'mute' ? ['Kiln Ceramics'] : []);
		inbox.setChecked(next === 'label' ? [1, 5] : []);
		if (next === 'label') setTimeout(() => setLabelOpen(true), 0);
	}

	return (
		<>
			<Controls
				value={view}
				onChange={show}
				views={[
					{ value: 'list', label: 'Inbox' },
					{ value: 'label', label: 'Labelling' },
					{ value: 'mute', label: 'Mute' },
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
				<div className="flex min-h-0 flex-1">
					<Places org={org} className="hidden w-60 shrink-0 border-e md:flex" />
					<div className="flex min-w-0 flex-1 flex-col">
						<div className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
							{inbox.checked.length ? (
								<>
									<span className="text-sm font-medium whitespace-nowrap">
										{inbox.checked.length} selected
									</span>
									<Button variant="outline" size="sm" onClick={() => keys.run('read')}>
										<MailOpenIcon />
										<span className="sr-only lg:not-sr-only">Mark read</span>
									</Button>
									<Button variant="outline" size="sm" onClick={() => keys.run('favorite')}>
										<StarIcon />
										<span className="sr-only lg:not-sr-only">Favorite</span>
									</Button>
									<Button variant="outline" size="sm" onClick={() => keys.run('archive')}>
										<ArchiveIcon />
										<span className="sr-only lg:not-sr-only">Archive</span>
									</Button>
									<Popover open={labelOpen} onOpenChange={setLabelOpen}>
										<PopoverTrigger render={<Button variant="outline" size="sm" />}>
											<TagIcon />
											<span className="sr-only sm:not-sr-only">Label</span>
										</PopoverTrigger>
										<PopoverContent align="start" className="w-64 p-0">
											<LabelList org={org} ids={inbox.checked} onDone={() => setLabelOpen(false)} />
										</PopoverContent>
									</Popover>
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
									<PlacesMenu org={org} />
									<h2 className="hidden text-sm font-medium md:block">{placeTitle(org)}</h2>
									<span className="hidden text-sm text-muted-foreground md:inline">
										{org.rows.length}
									</span>
									{org.q ? (
										<Button
											variant="outline"
											size="sm"
											className="ms-2"
											onClick={() => org.saveSearch(org.q)}
										>
											<BookmarkIcon />
											Save this search
										</Button>
									) : null}
									<Button
										variant="ghost"
										size="sm"
										className="ms-auto"
										onClick={() => keys.setHelp(true)}
									>
										<KeyboardIcon />
										<span className="sr-only sm:not-sr-only">Shortcuts</span>
										<Kbd className="max-sm:hidden">?</Kbd>
									</Button>
								</>
							)}
						</div>
						<OrgTable org={org} empty={org.q ? `Nothing matches “${org.q}”.` : 'Nothing here.'} />
					</div>
				</div>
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
			<ShortcutsDialog open={keys.help} onOpenChange={keys.setHelp} />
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

/** The left column: folders, labels and saved searches. */
function Places({ org, className }: { org: OrganizedInbox; className?: string }) {
	const { inbox, place } = org;
	return (
		<nav aria-label="Mailboxes" className={cn('flex-col gap-5 overflow-y-auto p-3', className)}>
			<ul className="grid gap-0.5">
				{folders.map((f) => (
					<li key={f.value}>
						<PlaceButton
							current={place.kind === 'folder' && inbox.folder === f.value}
							onClick={() => org.goFolder(f.value)}
							icon={<InboxIcon />}
							count={inbox.count(f.value)}
						>
							{f.label}
						</PlaceButton>
					</li>
				))}
			</ul>
			<section className="grid gap-1">
				<div className="flex items-center justify-between ps-2">
					<h2 className="text-xs font-medium text-muted-foreground">Labels</h2>
					<NewLabel org={org} />
				</div>
				<ul className="grid gap-0.5">
					{org.labels.map((l) => (
						<li key={l.id}>
							<PlaceButton
								current={place.kind === 'label' && place.id === l.id}
								onClick={() => org.go({ kind: 'label', id: l.id })}
								icon={
									<span className={cn('m-1 size-2 rounded-full', l.color)} aria-hidden="true" />
								}
								count={org.count(l.id)}
							>
								{l.name}
							</PlaceButton>
						</li>
					))}
				</ul>
			</section>
			<section className="grid gap-1">
				<h2 className="ps-2 text-xs font-medium text-muted-foreground">Saved searches</h2>
				<ul className="grid gap-0.5">
					{org.searches.map((s) => (
						<li key={s.id} className="group/search relative">
							<PlaceButton
								current={place.kind === 'search' && place.id === s.id}
								onClick={() => org.go({ kind: 'search', id: s.id })}
								icon={<BookmarkIcon />}
							>
								{s.name}
							</PlaceButton>
							<Button
								variant="ghost"
								size="icon-xs"
								className="absolute end-1 top-1/2 -translate-y-1/2 opacity-0 group-hover/search:opacity-100 focus-visible:opacity-100"
								aria-label={`Remove saved search ${s.name}`}
								onClick={() => org.removeSearch(s.id)}
							>
								<XIcon />
							</Button>
						</li>
					))}
				</ul>
				{org.searches.length === 0 ? (
					<p className="ps-2 text-xs text-muted-foreground">Search, then Save this search.</p>
				) : null}
			</section>
		</nav>
	);
}

function PlaceButton({
	current,
	onClick,
	icon,
	count,
	children
}: {
	current: boolean;
	onClick: () => void;
	icon: React.ReactNode;
	count?: number;
	children: React.ReactNode;
}) {
	return (
		<button
			type="button"
			aria-current={current ? 'page' : undefined}
			onClick={onClick}
			className={cn(
				'flex h-8 w-full items-center gap-2 rounded-md px-2 text-start text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4 [&_svg]:text-muted-foreground',
				current && 'bg-muted font-medium'
			)}
		>
			{icon}
			<span className="flex-1 truncate">{children}</span>
			{count !== undefined ? <span className="text-xs text-muted-foreground">{count}</span> : null}
		</button>
	);
}

function NewLabel({ org }: { org: OrganizedInbox }) {
	const [open, setOpen] = useState(false);
	const [name, setName] = useState('');
	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger render={<Button variant="ghost" size="icon-xs" aria-label="New label" />}>
				<PlusIcon />
			</PopoverTrigger>
			<PopoverContent align="start" className="w-64">
				<form
					className="grid gap-2"
					onSubmit={(event) => {
						event.preventDefault();
						if (!name.trim()) return;
						const id = org.createLabel(name.trim());
						org.go({ kind: 'label', id });
						setName('');
						setOpen(false);
					}}
				>
					<label htmlFor="new-label" className="text-sm font-medium">
						New label
					</label>
					<Input
						id="new-label"
						value={name}
						onChange={(event) => setName(event.target.value)}
						placeholder="Name"
					/>
					<Button type="submit" size="sm" disabled={!name.trim()}>
						Create
					</Button>
				</form>
			</PopoverContent>
		</Popover>
	);
}

/** Phones have no left column: the same places in a menu. */
function PlacesMenu({ org }: { org: OrganizedInbox }) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger render={<Button variant="outline" size="sm" className="md:hidden" />}>
				{placeTitle(org)}
				<ChevronDownIcon />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="start" className="w-56">
				{folders.map((f) => (
					<DropdownMenuItem key={f.value} onClick={() => org.goFolder(f.value)}>
						{f.label}
					</DropdownMenuItem>
				))}
				{org.labels.map((l) => (
					<DropdownMenuItem key={l.id} onClick={() => org.go({ kind: 'label', id: l.id })}>
						<span className={cn('m-1 size-2 rounded-full', l.color)} aria-hidden="true" />
						{l.name}
					</DropdownMenuItem>
				))}
				{org.searches.map((s) => (
					<DropdownMenuItem key={s.id} onClick={() => org.go({ kind: 'search', id: s.id })}>
						<BookmarkIcon />
						{s.name}
					</DropdownMenuItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
