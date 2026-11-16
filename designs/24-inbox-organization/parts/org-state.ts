'use client';

// Just enough local behaviour to make the organization designs clickable: labels, muted
// publishers and saved searches on top of the inbox's own mock state (design 02).
import { useState } from 'react';
import { useInbox } from '@/designs/02-inbox/parts/inbox-state';
import type { Delivery } from '@/designs/mock/data';

export type Label = { id: string; name: string; color: string };

/** Colours a new label can take, in turn. */
export const labelColors = [
	'bg-sky-500',
	'bg-amber-500',
	'bg-rose-500',
	'bg-emerald-500',
	'bg-violet-500',
	'bg-stone-500'
];

const startLabels: Label[] = [
	{ id: 'coffee', name: 'Coffee', color: 'bg-amber-500' },
	{ id: 'gift-ideas', name: 'Gift ideas', color: 'bg-rose-500' },
	{ id: 'read-later', name: 'Read later', color: 'bg-sky-500' }
];

/** Which mock deliveries start with which labels. */
const startTagged: Record<number, string[]> = {
	1: ['gift-ideas'],
	2: ['coffee'],
	4: ['read-later'],
	5: ['gift-ideas'],
	7: ['coffee']
};

export type SavedSearch = {
	id: string;
	name: string;
	/** Words to find in the publisher, title or preheader. */
	q: string;
	publisher?: string;
	unread?: boolean;
	/** Only promotions with this label. */
	label?: string;
};

const startSearches: SavedSearch[] = [
	{ id: 'sales', name: 'Sales', q: 'sale' },
	{
		id: 'northwind-unread',
		name: 'Northwind, unread',
		q: '',
		publisher: 'Northwind Coffee',
		unread: true
	}
];

/** What the list shows: a folder (design 02), one label, or a saved search. */
export type Place =
	| { kind: 'folder' }
	| { kind: 'label'; id: string }
	| { kind: 'search'; id: string };

function matches(d: Delivery, q: string) {
	const words = q.toLowerCase().split(/\s+/).filter(Boolean);
	const text = `${d.publisher} ${d.title} ${d.preheader}`.toLowerCase();
	return words.every((w) => text.includes(w));
}

export function useOrganizedInbox(start: { checked?: number[]; q?: string } = {}) {
	const inbox = useInbox({ open: false, checked: start.checked });
	const [labels, setLabels] = useState(startLabels);
	const [tagged, setTagged] = useState(startTagged);
	const [muted, setMuted] = useState<string[]>([]);
	const [searches, setSearches] = useState(startSearches);
	const [place, setPlace] = useState<Place>({ kind: 'folder' });
	const [q, setQ] = useState(start.q ?? '');

	const labelsOf = (id: number) =>
		(tagged[id] ?? [])
			.map((l) => labels.find((label) => label.id === l))
			.filter((l) => l !== undefined);

	const search = place.kind === 'search' ? searches.find((s) => s.id === place.id) : undefined;
	const label = place.kind === 'label' ? labels.find((l) => l.id === place.id) : undefined;

	const base =
		place.kind === 'folder'
			? inbox.visible
			: place.kind === 'label'
				? inbox.items.filter((d) => tagged[d.id]?.includes(place.id))
				: inbox.items.filter(
						(d) =>
							!d.archived &&
							matches(d, search?.q ?? '') &&
							(!search?.publisher || d.publisher === search.publisher) &&
							(!search?.unread || d.unread) &&
							(!search?.label || (tagged[d.id] ?? []).includes(search.label))
					);
	const rows = q ? base.filter((d) => matches(d, q)) : base;

	return {
		inbox,
		labels,
		labelsOf,
		muted,
		searches,
		place,
		label,
		search,
		q,
		setQ,
		rows,
		/** The publishers of these deliveries, each once. */
		publishersOf: (ids: number[]) => [
			...new Set(inbox.items.filter((d) => ids.includes(d.id)).map((d) => d.publisher))
		],
		go(next: Place) {
			setPlace(next);
			setQ('');
			inbox.setChecked([]);
		},
		goFolder(folder: Parameters<typeof inbox.setFolder>[0]) {
			inbox.setFolder(folder);
			setPlace({ kind: 'folder' });
			setQ('');
			inbox.setChecked([]);
		},
		count: (labelId: string) =>
			inbox.items.filter((d) => tagged[d.id]?.includes(labelId) && !d.archived).length,
		/** Whether every one of these deliveries has the label. */
		hasLabel: (ids: number[], labelId: string) =>
			ids.length > 0 && ids.every((id) => tagged[id]?.includes(labelId)),
		/** Adds the label to all of them, or takes it off all of them if they all have it. */
		toggleLabel(ids: number[], labelId: string) {
			setTagged((current) => {
				const all = ids.every((id) => current[id]?.includes(labelId));
				const next = { ...current };
				for (const id of ids) {
					const has = (next[id] ?? []).filter((l) => l !== labelId);
					next[id] = all ? has : [...has, labelId];
				}
				return next;
			});
		},
		createLabel(name: string, ids: number[] = []) {
			const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${labels.length}`;
			setLabels((current) => [
				...current,
				{ id, name, color: labelColors[current.length % labelColors.length] }
			]);
			if (ids.length) {
				setTagged((current) => {
					const next = { ...current };
					for (const d of ids) next[d] = [...(next[d] ?? []), id];
					return next;
				});
			}
			return id;
		},
		mute: (publishers: string[]) =>
			setMuted((current) => [...new Set([...current, ...publishers])]),
		unmute: (publisher: string) => setMuted((current) => current.filter((p) => p !== publisher)),
		saveSearch(name: string, extra: Omit<SavedSearch, 'id' | 'name' | 'q'> = {}) {
			const id = `search-${searches.length + 1}`;
			setSearches((current) => [...current, { id, name, q, ...extra }]);
			setPlace({ kind: 'search', id });
			setQ('');
			return id;
		},
		removeSearch(id: string) {
			setSearches((current) => current.filter((s) => s.id !== id));
			if (place.kind === 'search' && place.id === id) setPlace({ kind: 'folder' });
		}
	};
}

export type OrganizedInbox = ReturnType<typeof useOrganizedInbox>;

/** The list's heading for where it is. */
export function placeTitle(org: OrganizedInbox) {
	if (org.label) return org.label.name;
	if (org.search) return org.search.name;
	return { inbox: 'Inbox', unread: 'Unread', favorites: 'Favorites', archive: 'Archive' }[
		org.inbox.folder
	];
}
