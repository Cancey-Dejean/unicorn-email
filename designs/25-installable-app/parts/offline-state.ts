import { useState } from 'react';
import { useInbox } from '@/designs/02-inbox/parts/inbox-state';
import type { Delivery } from '@/designs/mock/data';

type Change = Partial<Pick<Delivery, 'unread' | 'favorite' | 'archived'>>;

/** A change made while offline, kept on the device until the connection is back. */
export type Waiting = { id: number; title: string; what: string; change: Change };

/** Roughly what one promotion takes on the device, its HTML and images. */
const sizePerPromotion = 0.14;

const describe = (change: Change) =>
	change.archived !== undefined
		? change.archived
			? 'Archived'
			: 'Moved to Inbox'
		: change.favorite !== undefined
			? change.favorite
				? 'Favorited'
				: 'Unfavorited'
			: change.unread
				? 'Marked unread'
				: 'Marked read';

/**
 * Just enough local behaviour to make the offline designs clickable: promotions you have opened
 * are kept on the device; offline, only those open, and changes wait until you're back online.
 */
export function useOfflineInbox() {
	const inbox = useInbox({ open: false });
	// Promotions already opened are the ones on the device.
	const [saved, setSaved] = useState<number[]>(() =>
		inbox.items.filter((d) => !d.unread).map((d) => d.id)
	);
	const [online, setOnline] = useState(true);
	const [waiting, setWaiting] = useState<Waiting[]>([]);
	const [synced, setSynced] = useState<number | null>(null);

	function change(id: number, next: Change) {
		inbox.update([id], next);
		if (online) return;
		const title = inbox.items.find((d) => d.id === id)?.title ?? '';
		setWaiting((current) => [
			...current.filter((w) => w.id !== id || Object.keys(w.change)[0] !== Object.keys(next)[0]),
			{ id, title, what: describe(next), change: next }
		]);
	}

	return {
		inbox,
		online,
		saved,
		waiting,
		/** How many changes were sent when the connection came back, until dismissed. */
		synced,
		dismissSynced: () => setSynced(null),
		isSaved: (id: number) => saved.includes(id),
		size: (saved.length * sizePerPromotion).toFixed(1),
		/** Offline, with `changes` already made there, for showing the screen. */
		goOffline(changes = 0) {
			setOnline(false);
			setSynced(null);
			const seeded = inbox.items
				.filter((d) => saved.includes(d.id) && !d.archived)
				.slice(0, changes)
				.map((d, i): Waiting => {
					const next: Change = i % 2 ? { archived: true } : { favorite: !d.favorite };
					inbox.update([d.id], next);
					return { id: d.id, title: d.title, what: describe(next), change: next };
				});
			setWaiting(seeded);
		},
		/** Back online after `count` changes made offline, for showing the screen. */
		cameBack(count: number) {
			setOnline(true);
			setWaiting([]);
			setSynced(count);
		},
		goOnline() {
			setOnline(true);
			setSynced(waiting.length || null);
			setWaiting([]);
		},
		/** Opening keeps a promotion on the device; offline, only kept ones open. */
		open(id: number) {
			if (!online && !saved.includes(id)) return;
			if (!saved.includes(id)) setSaved((current) => [...current, id]);
			if (!online && inbox.items.find((d) => d.id === id)?.unread) change(id, { unread: false });
			inbox.open(id);
		},
		toggle(id: number, key: 'favorite' | 'archived' | 'unread') {
			const item = inbox.items.find((d) => d.id === id);
			if (item) change(id, { [key]: !item[key] });
		},
		removeAll() {
			setSaved([]);
		},
		remove: (id: number) => setSaved((current) => current.filter((s) => s !== id))
	};
}

export type OfflineInbox = ReturnType<typeof useOfflineInbox>;
