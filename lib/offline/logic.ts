// What the offline inbox (issue 73) works out without touching storage, so it can be tested on
// its own: which kept rows a folder shows, applying a change made offline, merging changes that
// wait to sync, and what to drop when the device keeps too many.
import { folders, type Folder } from '@/lib/inbox';

/** A list row as the inbox query returns it, kept on the device. */
export type KeptRow = {
	_id: string;
	publisherName: string;
	publisherVerified: boolean;
	title: string;
	preheader: string;
	receivedAt: number;
	read: boolean;
	favorite: boolean;
	archived: boolean;
	test: boolean;
};

/** A promotion opened online, kept so it opens offline: what the reader needs to show it. */
export type KeptPromotion = {
	deliveryId: string;
	html: string;
	css: string;
	savedAt: number;
};

/** The changes the offline inbox can make, as `inbox.update` takes them. */
export type Change = { read?: boolean; favorite?: boolean; archived?: boolean };
export type Field = keyof Change;

/** A change made offline, waiting to be sent. One per promotion and field: the last one wins. */
export type WaitingChange = { key: string; deliveryId: string; field: Field; value: boolean };

/** How many opened promotions, and list rows, a device keeps. */
export const maxPromotions = 200;
export const maxRows = 500;

/** The folders a device keeps: everything but Deleted. */
export type OfflineFolder = Exclude<Folder, 'deleted'>;
export const isOfflineFolder = (value: unknown): value is OfflineFolder =>
	value !== 'deleted' && folders.some((f) => f.value === value);
export const offlineFolders = folders.filter((f) => f.value !== 'deleted');

const inFolder: Record<OfflineFolder, (row: KeptRow) => boolean> = {
	inbox: (r) => !r.archived,
	unread: (r) => !r.archived && !r.read,
	favorites: (r) => r.favorite,
	archive: (r) => r.archived
};

/** The kept rows a folder shows, newest first. */
export const rowsIn = (rows: readonly KeptRow[], folder: OfflineFolder) =>
	rows.filter(inFolder[folder]).toSorted((a, b) => b.receivedAt - a.receivedAt);

export const countIn = (rows: readonly KeptRow[], folder: OfflineFolder) =>
	rows.filter(inFolder[folder]).length;

export const keyOf = (deliveryId: string, field: Field) => `${deliveryId}:${field}`;

/** One waiting change per field of a change. */
export function waitingFor(deliveryId: string, change: Change): WaitingChange[] {
	return (Object.entries(change) as [Field, boolean | undefined][])
		.filter((entry): entry is [Field, boolean] => typeof entry[1] === 'boolean')
		.map(([field, value]) => ({ key: keyOf(deliveryId, field), deliveryId, field, value }));
}

/**
 * Adds changes to those already waiting. A later change to the same field replaces the earlier
 * one; one that puts the field back to what the server last had cancels it, so nothing is sent.
 */
export function mergeWaiting(
	waiting: readonly WaitingChange[],
	next: readonly WaitingChange[],
	/** The field's value as the server last reported it, if known. */
	serverValue: (deliveryId: string, field: Field) => boolean | undefined
): WaitingChange[] {
	const byKey = new Map(waiting.map((w) => [w.key, w]));
	for (const change of next) {
		if (serverValue(change.deliveryId, change.field) === change.value) byKey.delete(change.key);
		else byKey.set(change.key, change);
	}
	return [...byKey.values()];
}

/** A row with a change applied. */
export const applyChange = (row: KeptRow, change: Change): KeptRow => ({ ...row, ...change });

/** The promotions to drop so no more than `max` stay, oldest saved first. */
export function overflow(promotions: readonly KeptPromotion[], max = maxPromotions): string[] {
	return promotions
		.toSorted((a, b) => b.savedAt - a.savedAt)
		.slice(max)
		.map((p) => p.deliveryId);
}

/** The rows to drop so no more than `max` stay, oldest received first; kept promotions stay. */
export function rowOverflow(
	rows: readonly KeptRow[],
	keep: ReadonlySet<string>,
	max = maxRows
): string[] {
	const sorted = rows.toSorted((a, b) => b.receivedAt - a.receivedAt);
	const extra = sorted.length - max;
	if (extra <= 0) return [];
	return sorted
		.toReversed()
		.filter((r) => !keep.has(r._id))
		.slice(0, extra)
		.map((r) => r._id);
}

/** Copies only the fields the offline list shows, so nothing else of a row is kept. */
export const keptRow = (row: KeptRow): KeptRow => ({
	_id: row._id,
	publisherName: row.publisherName,
	publisherVerified: row.publisherVerified,
	title: row.title,
	preheader: row.preheader,
	receivedAt: row.receivedAt,
	read: row.read,
	favorite: row.favorite,
	archived: row.archived,
	test: row.test
});
