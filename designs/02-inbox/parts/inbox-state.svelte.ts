import { allDeliveries, type Delivery } from '$designs/mock/data';

export const folders = [
	{ value: 'inbox', label: 'Inbox' },
	{ value: 'unread', label: 'Unread' },
	{ value: 'favorites', label: 'Favorites' },
	{ value: 'archive', label: 'Archive' }
] as const;
export type Folder = (typeof folders)[number]['value'];

export const isFolder = (value: unknown): value is Folder => folders.some((f) => f.value === value);

const inFolder: Record<Folder, (d: Delivery) => boolean> = {
	inbox: (d) => !d.archived,
	unread: (d) => !d.archived && d.unread,
	favorites: (d) => d.favorite,
	archive: (d) => d.archived
};

/** Just enough local behaviour to make the inbox designs clickable. */
export class InboxState {
	items = $state<Delivery[]>(allDeliveries.map((d) => ({ ...d })));
	folder = $state<Folder>('inbox');
	openId = $state<number | null>(null);
	checked = $state<number[]>([]);

	visible = $derived(this.items.filter(inFolder[this.folder]));
	opened = $derived(this.items.find((d) => d.id === this.openId) ?? null);

	constructor({
		open = true,
		folder,
		openId
	}: { open?: boolean; folder?: string | null; openId?: number } = {}) {
		if (isFolder(folder)) this.folder = folder;
		if (openId && this.items.some((d) => d.id === openId)) this.open(openId);
		else if (open) this.open(this.items[0].id);
	}

	count(folder: Folder) {
		return this.items.filter(inFolder[folder]).length;
	}

	/** Opening a message marks it read, as the app will on reader entry. */
	open(id: number) {
		this.openId = id;
		this.update([id], { unread: false });
	}

	close() {
		this.openId = null;
	}

	update(ids: number[], change: Partial<Pick<Delivery, 'unread' | 'favorite' | 'archived'>>) {
		for (const item of this.items) if (ids.includes(item.id)) Object.assign(item, change);
	}

	toggle(id: number, key: 'unread' | 'favorite' | 'archived') {
		const item = this.items.find((d) => d.id === id);
		if (item) this.update([id], { [key]: !item[key] });
	}

	toggleChecked(id: number) {
		this.checked = this.checked.includes(id)
			? this.checked.filter((c) => c !== id)
			: [...this.checked, id];
	}
}
