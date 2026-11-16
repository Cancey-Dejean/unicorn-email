'use client';

// Wires the shortcuts to the mock inbox and the dialogs each option shows. An action applies to
// the selection, or to the focused row when nothing is selected.
import { useState } from 'react';
import { focusedRow, moveFocus } from './org-table';
import type { OrganizedInbox } from './org-state';
import type { PalettePage } from './palette';
import { useShortcuts, type ShortcutAction } from './shortcuts';

export const searchFieldId = 'inbox-search';

export function useInboxKeys(
	org: OrganizedInbox,
	/** Whether / opens the palette, for an inbox with no search field. */
	slashOpensPalette = false
) {
	const [palette, setPalette] = useState(false);
	const [page, setPage] = useState<PalettePage>('root');
	const [help, setHelp] = useState(false);
	const [muting, setMuting] = useState<string[]>([]);
	// The row focused when the palette opened: focus moves into the palette, so remember it.
	const [focused, setFocused] = useState<number | null>(null);

	const targets = () => {
		if (org.inbox.checked.length) return org.inbox.checked;
		const row = focusedRow() ?? focused;
		return row === null ? [] : [row];
	};

	function run(action: ShortcutAction) {
		const ids = targets();
		const { inbox } = org;
		const items = inbox.items.filter((d) => ids.includes(d.id));
		switch (action) {
			case 'next':
				return moveFocus(1);
			case 'previous':
				return moveFocus(-1);
			case 'search':
				if (!slashOpensPalette) return document.getElementById(searchFieldId)?.focus();
				setFocused(focusedRow());
				setPage('root');
				return setPalette(true);
			case 'help':
				return setHelp(true);
			case 'palette':
				setFocused(focusedRow());
				setPage('root');
				return setPalette(true);
			case 'select': {
				const row = focusedRow();
				return row === null ? undefined : inbox.toggleChecked(row);
			}
		}
		if (!ids.length) return;
		switch (action) {
			case 'archive':
				inbox.update(ids, { archived: !items.every((d) => d.archived) });
				return inbox.setChecked([]);
			case 'favorite':
				return inbox.update(ids, { favorite: !items.every((d) => d.favorite) });
			case 'read':
				return inbox.update(ids, { unread: !items.some((d) => d.unread) });
			case 'label':
				setFocused(focusedRow());
				setPage('label');
				return setPalette(true);
			case 'mute':
				return setMuting(org.publishersOf(ids));
		}
	}

	useShortcuts({
		next: () => run('next'),
		previous: () => run('previous'),
		select: () => run('select'),
		archive: () => run('archive'),
		favorite: () => run('favorite'),
		read: () => run('read'),
		label: () => run('label'),
		mute: () => run('mute'),
		search: () => run('search'),
		help: () => run('help'),
		palette: () => run('palette')
	});

	return {
		run,
		targets,
		palette,
		setPalette,
		page,
		setPage,
		/** Opens the palette, optionally straight on the labels, for one row or what has focus. */
		openPalette(onPage: PalettePage = 'root', row?: number) {
			setFocused(row ?? focusedRow());
			setPage(onPage);
			setPalette(true);
		},
		help,
		setHelp,
		muting,
		setMuting
	};
}
