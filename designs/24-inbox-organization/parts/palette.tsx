'use client';

// The command palette: actions on what's selected (or the focused promotion) with their keys,
// saving the current search, and going to any folder, label or saved search. Label… opens the
// labels in the same box rather than a second dialog.
import {
	ArchiveIcon,
	BookmarkIcon,
	InboxIcon,
	KeyboardIcon,
	MailOpenIcon,
	SearchIcon,
	StarIcon,
	TagIcon,
	VolumeXIcon
} from 'lucide-react';
import { useState } from 'react';
import {
	Command,
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
	CommandShortcut
} from '@/components/ui/command';
import { folders } from '@/designs/02-inbox/parts/inbox-state';
import { cn } from '@/lib/utils';
import { LabelList } from './label-picker';
import type { OrganizedInbox } from './org-state';
import { keysOf, type ShortcutAction } from './shortcuts';

export type PalettePage = 'root' | 'label';

export function Palette({
	org,
	open,
	onOpenChange,
	targets,
	page,
	onPageChange,
	run
}: {
	org: OrganizedInbox;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** The selection, or the focused promotion. */
	targets: number[];
	page: PalettePage;
	onPageChange: (page: PalettePage) => void;
	run: (action: ShortcutAction) => void;
}) {
	const [typed, setTyped] = useState('');
	const close = () => onOpenChange(false);
	const act = (action: ShortcutAction) => {
		close();
		run(action);
	};
	const subject =
		targets.length > 1
			? `${targets.length} selected`
			: targets.length === 1
				? org.inbox.items.find((d) => d.id === targets[0])?.title
				: undefined;

	return (
		<CommandDialog
			open={open}
			onOpenChange={(next) => {
				onOpenChange(next);
				if (!next) onPageChange('root');
			}}
			title="Commands"
			description="Run an action or go somewhere in the inbox"
			className="sm:max-w-lg"
		>
			{page === 'label' ? (
				<LabelList org={org} ids={targets} onDone={close} />
			) : (
				<Command>
					<CommandInput
						value={typed}
						onValueChange={setTyped}
						placeholder={subject ? `What to do with ${subject}…` : 'Search or go to…'}
					/>
					<CommandList>
						<CommandEmpty>Nothing matches.</CommandEmpty>
						{targets.length ? (
							<CommandGroup heading={subject}>
								<Action
									icon={ArchiveIcon}
									label="Archive"
									keys={keysOf('archive')}
									onSelect={() => act('archive')}
								/>
								<Action
									icon={StarIcon}
									label="Favorite"
									keys={keysOf('favorite')}
									onSelect={() => act('favorite')}
								/>
								<Action
									icon={MailOpenIcon}
									label="Mark read or unread"
									keys={keysOf('read')}
									onSelect={() => act('read')}
								/>
								<Action
									icon={TagIcon}
									label="Label…"
									keys={keysOf('label')}
									onSelect={() => onPageChange('label')}
								/>
								<Action
									icon={VolumeXIcon}
									label="Mute the publisher…"
									keys={keysOf('mute')}
									onSelect={() => act('mute')}
								/>
							</CommandGroup>
						) : null}
						{typed.trim() ? (
							<CommandGroup heading="Search">
								<CommandItem
									value={`search for ${typed}`}
									onSelect={() => {
										org.setQ(typed.trim());
										close();
									}}
								>
									<SearchIcon />
									Search for “{typed.trim()}”
								</CommandItem>
							</CommandGroup>
						) : org.q ? (
							<CommandGroup heading="Search">
								<CommandItem
									value={`save search ${org.q}`}
									onSelect={() => {
										org.saveSearch(org.q);
										close();
									}}
								>
									<BookmarkIcon />
									Save “{org.q}” as a search
								</CommandItem>
							</CommandGroup>
						) : null}
						<CommandGroup heading="Go to">
							{folders.map((f) => (
								<CommandItem
									key={f.value}
									value={`go ${f.label}`}
									onSelect={() => {
										org.goFolder(f.value);
										close();
									}}
								>
									<InboxIcon />
									{f.label}
								</CommandItem>
							))}
							{org.labels.map((l) => (
								<CommandItem
									key={l.id}
									value={`go label ${l.name}`}
									onSelect={() => {
										org.go({ kind: 'label', id: l.id });
										close();
									}}
								>
									<span className={cn('mx-1 size-2 rounded-full', l.color)} aria-hidden="true" />
									{l.name}
									<span className="ms-auto text-xs text-muted-foreground">Label</span>
								</CommandItem>
							))}
							{org.searches.map((s) => (
								<CommandItem
									key={s.id}
									value={`go search ${s.name}`}
									onSelect={() => {
										org.go({ kind: 'search', id: s.id });
										close();
									}}
								>
									<BookmarkIcon />
									{s.name}
									<span className="ms-auto text-xs text-muted-foreground">Saved search</span>
								</CommandItem>
							))}
						</CommandGroup>
						<CommandGroup heading="Help">
							<Action
								icon={KeyboardIcon}
								label="Keyboard shortcuts"
								keys={keysOf('help')}
								onSelect={() => act('help')}
							/>
						</CommandGroup>
					</CommandList>
				</Command>
			)}
		</CommandDialog>
	);
}

function Action({
	icon: Icon,
	label,
	keys,
	onSelect
}: {
	icon: React.ComponentType;
	label: string;
	keys: string[];
	onSelect: () => void;
}) {
	return (
		<CommandItem value={label} onSelect={onSelect}>
			<Icon />
			{label}
			<CommandShortcut>{keys.join(' ')}</CommandShortcut>
		</CommandItem>
	);
}
