'use client';

// Keeps this device's offline copy (issue 73) in step while the inbox is online: it claims the
// copy for whoever is signed in (wiping anyone else's), sends the changes made offline, and drops
// kept promotions the person can no longer read, checked at most once an hour.
import { useAuth } from '@clerk/nextjs';
import { useConvex, useMutation } from 'convex/react';
import { ConvexError } from 'convex/values';
import { useEffect, useSyncExternalStore } from 'react';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import type { Change } from '@/lib/offline/logic';
import {
	checkedAt,
	claim,
	forgetDeliveries,
	keptIds,
	markChecked,
	sent,
	waiting
} from '@/lib/offline/store';

const hour = 60 * 60 * 1000;
/** As `inbox.stillHere` takes them. */
const checkBatch = 700;

// How many changes were sent on reconnecting, for the list's note, until dismissed.
let synced: number | null = null;
const listeners = new Set<() => void>();
function setSynced(next: number | null) {
	synced = next;
	listeners.forEach((l) => l());
}

export function useSynced(): [number | null, () => void] {
	const count = useSyncExternalStore(
		(listener) => {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		() => synced,
		() => null
	);
	return [count, () => setSynced(null)];
}

export function OfflineSync() {
	const { userId } = useAuth();
	const convex = useConvex();
	const update = useMutation(api.inbox.update);

	useEffect(() => {
		if (!userId) return;
		let stopped = false;
		(async () => {
			await claim(userId);

			// One call per promotion, with every field that changed. A refusal (no longer theirs,
			// or hidden) drops the change: there is nothing left to apply it to. Any other failure,
			// such as the connection dropping again, keeps it and the rest waiting for next time.
			const changes = await waiting();
			const byDelivery = Map.groupBy(changes, (w) => w.deliveryId);
			let count = 0;
			for (const [deliveryId, fields] of byDelivery) {
				if (stopped) return;
				const change: Change = Object.fromEntries(fields.map((w) => [w.field, w.value]));
				try {
					await update({ deliveryIds: [deliveryId as Id<'inboxDeliveries'>], ...change });
					count += fields.length;
				} catch (error) {
					if (!(error instanceof ConvexError)) throw error;
					console.error('A change made offline was refused', error);
				}
				await sent(fields.map((w) => w.key));
			}
			if (count && !stopped) setSynced(count);

			if (Date.now() - (await checkedAt()) < hour) return;
			const ids = await keptIds();
			const here = new Set<string>();
			for (let i = 0; i < ids.length; i += checkBatch) {
				const batch = ids.slice(i, i + checkBatch);
				for (const id of await convex.query(api.inbox.stillHere, { deliveryIds: batch }))
					here.add(id);
			}
			if (stopped) return;
			await forgetDeliveries(ids.filter((id) => !here.has(id)));
			await markChecked();
		})().catch((error: unknown) => console.error('Could not sync the offline copy', error));
		return () => {
			stopped = true;
		};
	}, [userId, convex, update]);

	return null;
}
