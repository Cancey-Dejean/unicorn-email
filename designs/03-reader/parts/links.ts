import { resolve } from '$app/paths';
import type { Folder } from '$designs/02-inbox/parts/inbox-state.svelte';

// The chosen designs for the inbox (02) and the reader (03). The open promotion and the
// current folder travel in the URL so each screen can restore what the other was showing.

export function inboxHref(folder: Folder = 'inbox') {
	const path = resolve('/design/[group]/[option]', { group: '02-inbox', option: 'option-3' });
	return folder === 'inbox' ? path : `${path}?folder=${folder}`;
}

export function readerHref(id: number, folder: Folder = 'inbox') {
	const path = resolve('/design/[group]/[option]', { group: '03-reader', option: 'option-1' });
	return `${path}?id=${id}&folder=${folder}`;
}
