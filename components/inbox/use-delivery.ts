'use client';

import { useMutation, useQuery } from 'convex/react';
import {
	ArchiveIcon,
	ArchiveRestoreIcon,
	FlagIcon,
	MailIcon,
	StarIcon,
	type LucideIcon
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { frameSource, useLinkWindow } from '@/components/use-content-link';
import { api } from '@/convex/_generated/api';
import { keepPromotion } from '@/lib/offline/store';

/** `pressed` is set only for a toggle (Favorite), for `aria-pressed` and its filled star. */
export type ReaderAction = {
	/** Stable across label changes, so a toggled button keeps keyboard focus. */
	id: 'favorite' | 'archive' | 'unread' | 'report';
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
	const result = useQuery(api.inbox.get, { deliveryId });
	const removed = result != null && 'removed' in result;
	const reader = removed ? null : result;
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
		closeReport: () => setReporting(false)
	};
}
