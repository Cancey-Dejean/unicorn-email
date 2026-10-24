import { useState } from 'react';
import { allDeliveries, type Delivery } from '@/designs/mock/data';

export const folders = [
	{ value: 'inbox', label: 'Inbox' },
	{ value: 'unread', label: 'Unread' },
	{ value: 'favorites', label: 'Favorites' },
	{ value: 'archive', label: 'Archive' }
] as const;
export type Folder = (typeof folders)[number]['value'];

export const isFolder = (value: unknown): value is Folder => folders.some((f) => f.value === value);

// The open message stays in Unread after opening marks it read, so it keeps its place in the
// list (and its position in the reader) until another message is opened.
const inFolder: Record<Folder, (d: Delivery, openId: number | null) => boolean> = {
	inbox: (d) => !d.archived,
	unread: (d, openId) => !d.archived && (d.unread || d.id === openId),
	favorites: (d) => d.favorite,
	archive: (d) => d.archived
};

type Flags = Partial<Pick<Delivery, 'unread' | 'favorite' | 'archived'>>;

/** Just enough local behaviour to make the inbox designs clickable. */
export function useInbox({
	open = true,
	folder: initialFolder,
	openId: initialOpenId,
	checked: initialChecked = []
}: { open?: boolean; folder?: string | null; openId?: number; checked?: number[] } = {}) {
	const [items, setItems] = useState(() => {
		// Opening a message marks it read, as the app will on reader entry.
		const first = initialOpenId ?? (open ? allDeliveries[0].id : null);
		return allDeliveries.map((d) => (d.id === first ? { ...d, unread: false } : { ...d }));
	});
	const [folder, setFolder] = useState<Folder>(isFolder(initialFolder) ? initialFolder : 'inbox');
	const [openId, setOpenId] = useState<number | null>(() => {
		if (initialOpenId && allDeliveries.some((d) => d.id === initialOpenId)) return initialOpenId;
		return open ? allDeliveries[0].id : null;
	});
	const [checked, setChecked] = useState<number[]>(initialChecked);

	const update = (ids: number[], change: Flags) =>
		setItems((current) => current.map((d) => (ids.includes(d.id) ? { ...d, ...change } : d)));

	return {
		items,
		folder,
		setFolder,
		openId,
		checked,
		setChecked,
		visible: items.filter((d) => inFolder[folder](d, openId)),
		opened: items.find((d) => d.id === openId) ?? null,
		count: (f: Folder) => items.filter((d) => inFolder[f](d, openId)).length,
		update,
		open(id: number) {
			setOpenId(id);
			update([id], { unread: false });
		},
		close: () => setOpenId(null),
		toggle(id: number, key: keyof Flags) {
			const item = items.find((d) => d.id === id);
			if (item) update([id], { [key]: !item[key] });
		},
		toggleChecked: (id: number) =>
			setChecked((current) =>
				current.includes(id) ? current.filter((c) => c !== id) : [...current, id]
			)
	};
}

export type Inbox = ReturnType<typeof useInbox>;
