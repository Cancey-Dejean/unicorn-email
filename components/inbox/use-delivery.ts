'use client';

import { useMutation, useQuery } from 'convex/react';
import {
	ArchiveIcon,
	ArchiveRestoreIcon,
	FlagIcon,
	MailIcon,
	StarIcon,
	Trash2Icon,
	Undo2Icon,
	type LucideIcon
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { frameSource, useLinkWindow } from '@/components/use-content-link';
import { api } from '@/convex/_generated/api';
import type { Erasing } from './erase-dialog';
import { forgetDeliveries, keepPromotion } from '@/lib/offline/store';

/** `pressed` is set only for a toggle (Favorite), for `aria-pressed` and its filled star. */
export type ReaderAction = {
	/** Stable across label changes, so a toggled button keeps keyboard focus. */
	id: 'favorite' | 'archive' | 'delete' | 'erase' | 'unread' | 'report';
	label: string;
	icon: LucideIcon;
	pressed?: boolean;
	/** Done and can't be undone (Reported). It keeps keyboard focus, like a label change. */
	disabled?: boolean;
	run: () => void;
};

/**
 * One delivery for a reader, by the ID in the URL. Both the reading pane and the immersive view
 * use this, so they show the same revision: the one the delivery was sent with, or its
 * publisher's update to it (`inbox.get`).
 * Undefined while loading, null when it isn't the caller's to read, and then `removed` says
 * whether that's because it was taken down.
 *
 * Opening a promotion marks it read, once per visit, so Mark unread sticks.
 */
export function useDelivery(
	deliveryId: string,
	{ fullScreen = false }: { fullScreen?: boolean } = {}
) {
	const [erased, setErased] = useState<string | null>(null);
	const result = useQuery(api.inbox.get, { deliveryId });
	const removed = result != null && 'removed' in result;
	// Just deleted permanently here: the reader is on its way back to the list, so it doesn't say
	// the promotion can't be found.
	const reader = removed ? null : result === null && erased === deliveryId ? undefined : result;
	// Where the frame loads the promotion from (issue 62): a signed content-origin link, or in
	// place when there's none.
	const linkWindow = useLinkWindow(deliveryId);
	const link = useQuery(
		api.inbox.contentLink,
		reader ? { deliveryId, window: linkWindow } : 'skip'
	);
	// Its interactive version on the third origin (issue 76), when there's a link to one.
	const interactive = useQuery(
		api.inbox.interactiveLink,
		reader ? { deliveryId, window: linkWindow } : 'skip'
	);
	const engaged = useMutation(api.inbox.engaged);
	const update = useMutation(api.inbox.update);
	const opened = useMutation(api.inbox.opened);
	const marked = useRef<string | null>(null);
	const counted = useRef<string | null>(null);
	const [reporting, setReporting] = useState(false);
	const [erasing, setErasing] = useState<Erasing[]>([]);

	useEffect(() => {
		if (!reader || reader.delivery.read || marked.current === deliveryId) return;
		marked.current = deliveryId;
		update({ deliveryIds: [reader.delivery._id], read: true }).catch((error: unknown) => {
			console.error('Could not mark the promotion read', error);
		});
	}, [reader, deliveryId, update]);

	// Kept on this device, read, so it opens offline too (issue 73).
	const kept = useRef<string | null>(null);
	useEffect(() => {
		// Again when it's updated while open (design 37).
		const key = `${deliveryId}:${reader?.revisionNumber}`;
		if (!reader || kept.current === key) return;
		// A deleted one isn't kept; restoring it while open keeps it again.
		if (reader.delivery.deleted) {
			kept.current = null;
			return;
		}
		kept.current = key;
		keepPromotion({ ...reader.delivery, read: true }, reader.html, reader.css).catch(
			(error: unknown) => console.error('Could not keep the promotion offline', error)
		);
	}, [reader, deliveryId]);

	// The first open, and the first full-screen open, count toward the publisher's totals
	// (issue 67). The server records each once, so opening again changes nothing.
	useEffect(() => {
		const key = `${deliveryId}:${fullScreen}`;
		if (!reader || counted.current === key) return;
		counted.current = key;
		opened({ deliveryId: reader.delivery._id, fullScreen }).catch((error: unknown) => {
			console.error('Could not record the open', error);
		});
	}, [reader, deliveryId, fullScreen, opened]);

	const delivery = reader?.delivery;
	const set = (change: {
		favorite?: boolean;
		archived?: boolean;
		read?: boolean;
		hidden?: boolean;
	}) => {
		if (!delivery) return;
		update({ deliveryIds: [delivery._id], ...change }).catch((error: unknown) => {
			console.error('Could not update the promotion', error);
		});
	};
	const setDeleted = (deleted: boolean) => {
		if (!delivery) return;
		set({ hidden: deleted });
		if (!deleted) return;
		forgetDeliveries([delivery._id]).catch((error: unknown) =>
			console.error('Could not drop the offline copy', error)
		);
	};

	const actions: ReaderAction[] = delivery
		? [
				// Deleted: it's in no other folder, so only getting it back makes sense.
				...(delivery.deleted
					? []
					: [
							{
								id: 'favorite' as const,
								label: delivery.favorite ? 'Favorited' : 'Favorite',
								icon: StarIcon,
								pressed: delivery.favorite,
								run: () => set({ favorite: !delivery.favorite })
							},
							{
								id: 'archive' as const,
								label: delivery.archived ? 'Unarchive' : 'Archive',
								icon: delivery.archived ? ArchiveRestoreIcon : ArchiveIcon,
								run: () => set({ archived: !delivery.archived })
							}
						]),
				{
					// One button for both, so it keeps keyboard focus.
					id: 'delete',
					label: delivery.deleted ? 'Restore' : 'Delete',
					icon: delivery.deleted ? Undo2Icon : Trash2Icon,
					run: () => setDeleted(!delivery.deleted)
				},
				...(delivery.deleted
					? [
							{
								id: 'erase' as const,
								label: 'Delete permanently',
								icon: Trash2Icon,
								run: () => setErasing([delivery])
							}
						]
					: []),
				{ id: 'unread', label: 'Mark unread', icon: MailIcon, run: () => set({ read: false }) },
				// A test send is the member's own, so there is nothing to report.
				...(delivery.test
					? []
					: [
							{
								id: 'report' as const,
								label: reader?.reported ? 'Reported' : 'Report',
								icon: FlagIcon,
								disabled: reader?.reported,
								run: () => setReporting(true)
							}
						])
			]
		: [];

	return {
		reader,
		removed,
		frame: frameSource(link),
		interactive,
		// The server counts each event once per delivery, and only events its components list.
		onEngagement: (event: string) => {
			if (!delivery) return;
			engaged({ deliveryId: delivery._id, event }).catch((error: unknown) => {
				console.error('Could not record the engagement', error);
			});
		},
		actions,
		reporting,
		closeReport: () => setReporting(false),
		erasing,
		closeErase: () => setErasing([]),
		onErased: () => setErased(deliveryId)
	};
}
