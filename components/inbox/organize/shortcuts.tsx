'use client';

// Keyboard shortcuts for the inbox (issue 72). One list, so the help dialog, the palette's hints
// and the handlers can't disagree. Single keys never fire while typing, or while a dialog, sheet
// or menu is open; ⌘K / Ctrl+K works anywhere on the inbox.
import { SearchIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export type ShortcutAction =
	| 'next'
	| 'previous'
	| 'select'
	| 'archive'
	| 'delete'
	/** Delete permanently, in Deleted: it has no key, as it can't be undone. */
	| 'erase'
	| 'favorite'
	| 'read'
	| 'label'
	| 'mute'
	| 'search'
	| 'help'
	| 'palette';

export const shortcutGroups: {
	title: string;
	items: { action: ShortcutAction | 'open'; keys: string[]; label: string }[];
}[] = [
	{
		title: 'Moving around',
		items: [
			{ action: 'next', keys: ['J'], label: 'Next promotion' },
			{ action: 'previous', keys: ['K'], label: 'Previous promotion' },
			{ action: 'open', keys: ['Enter'], label: 'Open it' },
			{ action: 'search', keys: ['/'], label: 'Search' },
			{ action: 'palette', keys: ['⌘', 'K'], label: 'Commands' }
		]
	},
	{
		title: 'On the promotion, or everything selected',
		items: [
			{ action: 'select', keys: ['X'], label: 'Select or unselect' },
			{ action: 'archive', keys: ['E'], label: 'Archive or move to Inbox' },
			{ action: 'delete', keys: ['#'], label: 'Delete or restore' },
			{ action: 'favorite', keys: ['S'], label: 'Favorite' },
			{ action: 'read', keys: ['U'], label: 'Mark read or unread' },
			{ action: 'label', keys: ['L'], label: 'Label' },
			{ action: 'mute', keys: ['M'], label: 'Mute the publisher' }
		]
	},
	{
		title: 'Help',
		items: [{ action: 'help', keys: ['?'], label: 'Keyboard shortcuts' }]
	}
];

const keyFor: Record<string, ShortcutAction> = {
	j: 'next',
	k: 'previous',
	x: 'select',
	e: 'archive',
	'#': 'delete',
	s: 'favorite',
	u: 'read',
	l: 'label',
	m: 'mute',
	'/': 'search',
	'?': 'help'
};

export const keysOf = (action: ShortcutAction) =>
	shortcutGroups.flatMap((g) => g.items).find((i) => i.action === action)?.keys ?? [];

function busy(target: EventTarget | null) {
	if (!(target instanceof HTMLElement)) return false;
	return (
		target.isContentEditable ||
		['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
		target.closest('[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]') !==
			null
	);
}

/** Runs the handlers for their keys while `enabled`. */
export function useShortcuts(
	handlers: Partial<Record<ShortcutAction, () => void>>,
	enabled = true
) {
	const latest = useRef(handlers);
	useEffect(() => {
		latest.current = handlers;
	});
	useEffect(() => {
		if (!enabled) return;
		function onKey(event: KeyboardEvent) {
			if (event.defaultPrevented) return;
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
				if (document.querySelector('[role="dialog"]')) return;
				event.preventDefault();
				latest.current.palette?.();
				return;
			}
			if (event.metaKey || event.ctrlKey || event.altKey || busy(event.target)) return;
			if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
			const action = keyFor[event.key.toLowerCase()] ?? keyFor[event.key];
			const run = action && latest.current[action];
			if (run) {
				event.preventDefault();
				run();
			}
		}
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [enabled]);
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
	return (
		<kbd
			className={cn(
				'inline-flex h-5 min-w-5 items-center justify-center rounded border bg-muted px-1 font-sans text-[11px] font-medium text-muted-foreground',
				className
			)}
		>
			{children}
		</kbd>
	);
}

/** Every shortcut, grouped, with a field to find one. */
export function ShortcutsDialog({
	open,
	onOpenChange
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const [filter, setFilter] = useState('');
	const groups = shortcutGroups
		.map((g) => ({
			...g,
			items: g.items.filter((i) => i.label.toLowerCase().includes(filter.toLowerCase()))
		}))
		.filter((g) => g.items.length);
	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				onOpenChange(next);
				if (!next) setFilter('');
			}}
		>
			<DialogContent className="sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle>Keyboard shortcuts</DialogTitle>
					<DialogDescription>
						They work in the inbox list, but not while you’re typing.
					</DialogDescription>
				</DialogHeader>
				<div className="relative">
					<SearchIcon className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
					<Input
						value={filter}
						onChange={(event) => setFilter(event.target.value)}
						placeholder="Find a shortcut"
						aria-label="Find a shortcut"
						className="ps-8"
					/>
				</div>
				<div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
					{groups.map((group) => (
						<section key={group.title} className="grid content-start gap-2">
							<h3 className="text-xs font-medium text-muted-foreground">{group.title}</h3>
							<dl className="grid gap-1.5">
								{group.items.map((item) => (
									<div key={item.label} className="flex items-center justify-between gap-4 text-sm">
										<dt>{item.label}</dt>
										<dd className="flex gap-1">
											{item.keys.map((k) => (
												<Kbd key={k}>{k}</Kbd>
											))}
										</dd>
									</div>
								))}
							</dl>
						</section>
					))}
					{groups.length === 0 ? (
						<p className="text-sm text-muted-foreground">No shortcut matches “{filter}”.</p>
					) : null}
				</div>
			</DialogContent>
		</Dialog>
	);
}
