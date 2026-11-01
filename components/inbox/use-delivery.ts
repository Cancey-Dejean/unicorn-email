'use client';

import { useMutation, useQuery } from 'convex/react';
import { ArchiveIcon, ArchiveRestoreIcon, MailIcon, StarIcon, type LucideIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { api } from '@/convex/_generated/api';

/** `pressed` is set only for a toggle (Favorite), for `aria-pressed` and its filled star. */
export type ReaderAction = {
	/** Stable across label changes, so a toggled button keeps keyboard focus. */
	id: 'favorite' | 'archive' | 'unread';
	label: string;
	icon: LucideIcon;
	pressed?: boolean;
	run: () => void;
};

/**
 * One delivery for a reader, by the ID in the URL. Both the reading pane and the immersive view
 * use this, so they show the same revision: the one the delivery was sent with (`inbox.get`).
 * Undefined while loading, null when it isn't the caller's to read, and then `removed` says
 * whether that's because it was taken down.
 *
 * Opening a promotion marks it read, once per visit, so Mark unread sticks.
 */
export function useDelivery(deliveryId: string) {
	const result = useQuery(api.inbox.get, { deliveryId });
	const removed = result != null && 'removed' in result;
	const reader = removed ? null : result;
	const update = useMutation(api.inbox.update);
	const marked = useRef<string | null>(null);

	useEffect(() => {
		if (!reader || reader.delivery.read || marked.current === deliveryId) return;
		marked.current = deliveryId;
		update({ deliveryIds: [reader.delivery._id], read: true }).catch((error: unknown) => {
			console.error('Could not mark the promotion read', error);
		});
	}, [reader, deliveryId, update]);

	const delivery = reader?.delivery;
	const set = (change: { favorite?: boolean; archived?: boolean; read?: boolean }) => {
		if (!delivery) return;
		update({ deliveryIds: [delivery._id], ...change }).catch((error: unknown) => {
			console.error('Could not update the promotion', error);
		});
	};

	const actions: ReaderAction[] = delivery
		? [
				{
					id: 'favorite',
					label: delivery.favorite ? 'Favorited' : 'Favorite',
					icon: StarIcon,
					pressed: delivery.favorite,
					run: () => set({ favorite: !delivery.favorite })
				},
				{
					id: 'archive',
					label: delivery.archived ? 'Unarchive' : 'Archive',
					icon: delivery.archived ? ArchiveRestoreIcon : ArchiveIcon,
					run: () => set({ archived: !delivery.archived })
				},
				{ id: 'unread', label: 'Mark unread', icon: MailIcon, run: () => set({ read: false }) }
			]
		: [];

	return { reader, removed, actions };
}
