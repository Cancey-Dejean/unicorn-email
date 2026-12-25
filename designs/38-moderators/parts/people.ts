'use client';

// The people on a site admin's Users page, and who of them is a Site Moderator.
import { useState } from 'react';

export type Person = { id: string; name: string; email: string; brand?: string; joined: string };

export const people: Person[] = [
	{ id: 'u1', name: 'Jordan Vale', email: 'jordan@example.com', joined: 'Mar 3, 2026' },
	{
		id: 'u2',
		name: 'Ines Okafor',
		email: 'ines@studio-okafor.com',
		brand: 'Alder & Oak',
		joined: 'Oct 1, 2026'
	},
	{ id: 'u3', name: 'Riley Chen', email: 'riley@example.com', joined: 'Jun 18, 2026' },
	{
		id: 'u4',
		name: 'Theo Barros',
		email: 'theo@alderandoak.com',
		brand: 'Alder & Oak',
		joined: 'Sep 9, 2026'
	}
];

export const moderatorCan =
	'Decides reports, warnings and held sends for every brand except their own. Can’t verify or suspend brands, decide appeals or manage people.';

export function useModerators() {
	const [ids, setIds] = useState(['u2']);
	return {
		isModerator: (id: string) => ids.includes(id),
		moderators: people.filter((p) => ids.includes(p.id)),
		set: (id: string, on: boolean) =>
			setIds((all) => (on ? [...all.filter((i) => i !== id), id] : all.filter((i) => i !== id)))
	};
}
