'use client';

// The inbox's command palette (issue 72): actions on what's selected or focused, with their keys;
// search and save a search; go to any folder, saved view or label. Label… opens the labels in the
// same box.
import {
	ArchiveIcon,
	BookmarkIcon,
	InboxIcon,
	KeyboardIcon,
	MailOpenIcon,
	SearchIcon,
	StarIcon,
	TagIcon,
	Trash2Icon,
	Undo2Icon,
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
import type { Id } from '@/convex/_generated/dataModel';
import { folders, type InboxView } from '@/lib/inbox';
import { LabelDot, LabelList, type Label } from './labels';
import { keysOf, type ShortcutAction } from './shortcuts';
import type { SavedView } from './views';

export type PalettePage = 'root' | 'label';

export function Palette({
	open,
	onOpenChange,
	page,
	onPageChange,
	view,
	labels,
	views,
	targets,
	subject,
	applied,
	run,
	go,
	onSaveSearch
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	page: PalettePage;
	onPageChange: (page: PalettePage) => void;
	view: InboxView;
	labels: Label[];
	views: SavedView[];
	/** The selection, or the focused promotion. */
	targets: Id<'inboxDeliveries'>[];
	/** What the targets are called: "2 selected" or a title. */
	subject?: string;
	applied: (labelId: Id<'labels'>) => boolean;
	run: (action: ShortcutAction) => void;
	go: (view: InboxView) => void;
	onSaveSearch: () => void;
}) {
	const [typed, setTyped] = useState('');
	/** In Deleted, a promotion can only be restored, deleted permanently or marked read. */
	const deleted = view.folder === 'deleted';
	const close = () => onOpenChange(false);
	const act = (action: ShortcutAction) => {
		close();
		run(action);
	};
	const to = (next: InboxView) => {
		close();
		go(next);
	};

	return (
		<CommandDialog
			open={open}
			onOpenChange={(next) => {
				onOpenChange(next);
				if (!next) {
					onPageChange('root');
					setTyped('');
				}
			}}
			title="Commands"
			description="Run an action, search or go somewhere in your inbox"
			className="sm:max-w-lg"
		>
			{page === 'label' ? (
				<LabelList labels={labels} deliveryIds={targets} applied={applied} onDone={close} />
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
								{deleted ? null : (
									<>
										<Action
											icon={ArchiveIcon}
											label="Archive or move to Inbox"
											action="archive"
											onSelect={act}
										/>
										<Action icon={StarIcon} label="Favorite" action="favorite" onSelect={act} />
									</>
								)}
								<Action
									icon={deleted ? Undo2Icon : Trash2Icon}
									label={deleted ? 'Restore' : 'Delete'}
									action="delete"
									onSelect={act}
								/>
								{deleted ? (
									<Action
										icon={Trash2Icon}
										label="Delete permanently…"
										action="erase"
										onSelect={act}
									/>
								) : null}
								<Action
									icon={MailOpenIcon}
									label="Mark read or unread"
									action="read"
									onSelect={act}
								/>
								{deleted ? null : (
									<>
										<CommandItem value="Label…" onSelect={() => onPageChange('label')}>
											<TagIcon />
											Label…
											<CommandShortcut>{keysOf('label').join(' ')}</CommandShortcut>
										</CommandItem>
										<Action
											icon={VolumeXIcon}
											label="Mute the publisher…"
											action="mute"
											onSelect={act}
										/>
									</>
								)}
							</CommandGroup>
						) : null}
						{typed.trim() ? (
							<CommandGroup heading="Search">
								<CommandItem
									value={`search for ${typed}`}
									onSelect={() => to({ ...view, q: typed.trim() })}
								>
									<SearchIcon />
									Search for “{typed.trim()}”
								</CommandItem>
							</CommandGroup>
						) : view.q ? (
							<CommandGroup heading="Search">
								<CommandItem
									value={`save search ${view.q}`}
									onSelect={() => {
										close();
										onSaveSearch();
									}}
								>
									<BookmarkIcon />
									Save “{view.q}” as a view…
								</CommandItem>
							</CommandGroup>
						) : null}
						<CommandGroup heading="Go to">
							{folders.map((f) => (
								<CommandItem
									key={f.value}
									value={`go ${f.label}`}
									onSelect={() => to({ folder: f.value, q: '' })}
								>
									<InboxIcon />
									{f.label}
								</CommandItem>
							))}
							{views.map((v) => (
								<CommandItem
									key={v._id}
									value={`go view ${v.name}`}
									onSelect={() =>
										to({
											folder: v.folder,
											q: v.q,
											publisherId: v.publisherId,
											labelId: v.labelId,
											unread: v.unread
										})
									}
								>
									<BookmarkIcon />
									{v.name}
									<CommandShortcut className="tracking-normal">View</CommandShortcut>
								</CommandItem>
							))}
							{labels.map((l) => (
								<CommandItem
									key={l._id}
									value={`go label ${l.name}`}
									onSelect={() => to({ folder: view.folder, q: '', labelId: l._id })}
								>
									<LabelDot color={l.color} className="mx-1" />
									{l.name}
									<CommandShortcut className="tracking-normal">Label</CommandShortcut>
								</CommandItem>
							))}
						</CommandGroup>
						<CommandGroup heading="Help">
							<Action icon={KeyboardIcon} label="Keyboard shortcuts" action="help" onSelect={act} />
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
	action,
	onSelect
}: {
	icon: React.ComponentType;
	label: string;
	action: ShortcutAction;
	onSelect: (action: ShortcutAction) => void;
}) {
	return (
		<CommandItem value={label} onSelect={() => onSelect(action)}>
			<Icon />
			{label}
			<CommandShortcut>{keysOf(action).join(' ')}</CommandShortcut>
		</CommandItem>
	);
}
