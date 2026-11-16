'use client';

// 24 Inbox organization · Option 2: Everything from ⌘K
//
// The inbox looks as it does today. The search field becomes "Search or run a command", the one
// way to everything new: search, save a search, go to a label or saved search, and act on what's
// selected or focused — label, mute, archive — with each action's key beside it. A line at the
// foot of the list teaches the keys; where you are shows as a chip you can save or clear.
//
// Mobbin references (researched through the Mobbin MCP):
// - Superhuman Mail — https://mobbin.com/screens/1f3fb485-0f95-4826-bca2-74fed2449f6f
//   Taken: one command box over the inbox listing actions (Label, Remove from label) with their
//   key on the right.
// - ClickUp — https://mobbin.com/screens/137326d0-2a37-48a8-8d27-cf85dee3d85e
//   Taken: search and commands in one box at the top of the page, with a hint along its foot.
// - Notion Mail — https://mobbin.com/screens/8aec2e56-7abe-4a9f-8117-b4e5392db612
//   Taken: what the list is showing as removable chips above it.
import {
	ArchiveIcon,
	BookmarkIcon,
	CommandIcon,
	EyeOffIcon,
	MailOpenIcon,
	SearchIcon,
	StarIcon,
	TagIcon,
	XIcon
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { folders, isFolder } from '@/designs/02-inbox/parts/inbox-state';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { MuteDialog } from './parts/mute-dialog';
import { OrgTable } from './parts/org-table';
import { useOrganizedInbox } from './parts/org-state';
import { Palette } from './parts/palette';
import { ReaderSheet } from './parts/reader-sheet';
import { Kbd, ShortcutsDialog } from './parts/shortcuts';
import { useInboxKeys } from './parts/use-inbox-keys';

type View = 'list' | 'palette' | 'label' | 'shortcuts';

export default function EverythingFromCommandK() {
	const org = useOrganizedInbox();
	const keys = useInboxKeys(org, true);
	const [view, setView] = useState<View>('list');
	const { inbox } = org;

	function show(next: View) {
		setView(next);
		keys.setHelp(next === 'shortcuts');
		inbox.setChecked(next === 'palette' ? [2, 4] : next === 'label' ? [1] : []);
		if (next === 'palette' || next === 'label') {
			keys.setPage(next === 'label' ? 'label' : 'root');
			keys.setPalette(true);
		} else keys.setPalette(false);
	}

	const chip =
		(org.label ?? org.search)
			? { kind: org.label ? 'Label' : 'Saved search', name: (org.label ?? org.search)!.name }
			: null;

	return (
		<>
			<Controls
				value={view}
				onChange={show}
				views={[
					{ value: 'list', label: 'Inbox' },
					{ value: 'palette', label: 'Commands' },
					{ value: 'label', label: 'Labelling' },
					{ value: 'shortcuts', label: 'Shortcuts' }
				]}
			/>
			<InboxShell
				actions={
					<Button
						variant="outline"
						size="sm"
						className="w-64 justify-start whitespace-nowrap text-muted-foreground max-sm:w-auto"
						onClick={() => keys.openPalette()}
					>
						<SearchIcon />
						<span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
							Search or run a command
						</span>
						<span className="ms-auto flex gap-0.5 max-sm:hidden">
							<Kbd>⌘</Kbd>
							<Kbd>K</Kbd>
						</span>
					</Button>
				}
			>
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
							<Button variant="outline" size="sm">
								<EyeOffIcon />
								<span className="sr-only lg:not-sr-only">Hide</span>
							</Button>
							<Button variant="outline" size="sm" onClick={() => keys.openPalette()}>
								<CommandIcon />
								<span className="sr-only sm:not-sr-only">More</span>
								<Kbd className="max-sm:hidden">⌘K</Kbd>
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
							<Tabs
								value={org.place.kind === 'folder' ? inbox.folder : ''}
								onValueChange={(value) => isFolder(value) && org.goFolder(value)}
							>
								<TabsList aria-label="Folders">
									{folders.map((f) => (
										<TabsTrigger key={f.value} value={f.value}>
											{f.label}{' '}
											<span className="text-muted-foreground">{inbox.count(f.value)}</span>
										</TabsTrigger>
									))}
								</TabsList>
							</Tabs>
							{chip || org.q ? (
								<div className="flex min-w-0 items-center gap-1.5">
									{chip ? (
										<Chip
											icon={chip.kind === 'Label' ? <TagIcon /> : <BookmarkIcon />}
											onRemove={() => org.goFolder(inbox.folder)}
											label={`${chip.kind}: ${chip.name}`}
										/>
									) : null}
									{org.q ? (
										<>
											<Chip
												icon={<SearchIcon />}
												onRemove={() => org.setQ('')}
												label={`“${org.q}”`}
											/>
											<Button variant="ghost" size="sm" onClick={() => org.saveSearch(org.q)}>
												<BookmarkIcon />
												Save search
											</Button>
										</>
									) : null}
								</div>
							) : null}
						</>
					)}
				</div>
				<OrgTable org={org} empty={org.q ? `Nothing matches “${org.q}”.` : 'Nothing here.'} />
				<footer className="hidden h-9 shrink-0 items-center gap-4 border-t px-4 text-xs text-muted-foreground sm:flex">
					<Hint keys={['J', 'K']}>move</Hint>
					<Hint keys={['X']}>select</Hint>
					<Hint keys={['E']}>archive</Hint>
					<Hint keys={['L']}>label</Hint>
					<Hint keys={['⌘', 'K']}>everything else</Hint>
					<button
						type="button"
						className="ms-auto rounded-sm underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
						onClick={() => keys.setHelp(true)}
					>
						All shortcuts
					</button>
				</footer>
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

function Chip({
	icon,
	label,
	onRemove
}: {
	icon: React.ReactNode;
	label: string;
	onRemove: () => void;
}) {
	return (
		<span className="inline-flex h-7 min-w-0 items-center gap-1 rounded-full border bg-muted/50 ps-2 pe-0.5 text-xs [&>svg]:size-3.5 [&>svg]:shrink-0 [&>svg]:text-muted-foreground">
			{icon}
			<span className="truncate">{label}</span>
			<Button
				variant="ghost"
				size="icon-xs"
				className="rounded-full"
				aria-label={`Clear ${label}`}
				onClick={onRemove}
			>
				<XIcon />
			</Button>
		</span>
	);
}

function Hint({ keys, children }: { keys: string[]; children: React.ReactNode }) {
	return (
		<span className={cn('flex items-center gap-1')}>
			{keys.map((k) => (
				<Kbd key={k}>{k}</Kbd>
			))}
			{children}
		</span>
	);
}
