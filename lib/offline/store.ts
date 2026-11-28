// The device's copy of the inbox for offline reading (issue 73), in IndexedDB: list rows, the
// promotions opened online, and changes made offline waiting to sync. It belongs to one signed-in
// person: it is wiped when someone else signs in on this device, and when they sign out.
//
// Only this origin can read it. A promotion is kept as the HTML and CSS the reader renders in its
// sandboxed frame, never run.
import {
	keptRow,
	mergeWaiting,
	overflow,
	rowOverflow,
	waitingFor,
	type Change,
	type KeptPromotion,
	type KeptRow,
	type WaitingChange
} from './logic';

const name = 'unicorn-email-offline';
const version = 1;
type Store = 'meta' | 'rows' | 'promotions' | 'waiting';
const stores: Record<Store, string> = {
	meta: 'key',
	rows: '_id',
	promotions: 'deliveryId',
	waiting: 'key'
};

/** Caches the app worker keeps (public/sw.js); wiped with the store. */
const workerCaches = ['unicorn-pages', 'unicorn-static'];

const supported = () => typeof indexedDB !== 'undefined';

let opening: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
	opening ??= new Promise((resolve, reject) => {
		const request = indexedDB.open(name, version);
		request.onupgradeneeded = () => {
			for (const [store, keyPath] of Object.entries(stores)) {
				if (!request.result.objectStoreNames.contains(store)) {
					request.result.createObjectStore(store, { keyPath });
				}
			}
		};
		request.onsuccess = () => {
			// Another tab deleting the database closes this connection rather than blocking it.
			request.result.onversionchange = () => {
				request.result.close();
				opening = null;
			};
			resolve(request.result);
		};
		request.onerror = () => {
			opening = null;
			reject(request.error ?? new Error('Could not open the offline store'));
		};
	});
	return opening;
}

const done = (tx: IDBTransaction) =>
	new Promise<void>((resolve, reject) => {
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error ?? new Error('Offline store write failed'));
		tx.onabort = () => reject(tx.error ?? new Error('Offline store write aborted'));
	});

const result = <T>(request: IDBRequest<T>) =>
	new Promise<T>((resolve, reject) => {
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error ?? new Error('Offline store read failed'));
	});

async function all<T>(store: Store): Promise<T[]> {
	const db = await open();
	return result(db.transaction(store).objectStore(store).getAll() as IDBRequest<T[]>);
}

async function write(
	names: Store[],
	run: (stores: Record<Store, IDBObjectStore>) => void
): Promise<void> {
	const db = await open();
	const tx = db.transaction(names, 'readwrite');
	run(
		Object.fromEntries(names.map((n) => [n, tx.objectStore(n)])) as Record<Store, IDBObjectStore>
	);
	await done(tx);
	changed();
}

// Subscribers hear about every write, so the offline list and counts stay current.
const listeners = new Set<() => void>();
function changed() {
	for (const listener of listeners) listener();
}
export function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export type Snapshot = {
	rows: KeptRow[];
	/** IDs of the promotions kept on this device. */
	kept: string[];
	waiting: WaitingChange[];
};

export const emptySnapshot: Snapshot = { rows: [], kept: [], waiting: [] };

/** Everything the offline inbox shows, read in one go. */
export async function snapshot(): Promise<Snapshot> {
	if (!supported()) return emptySnapshot;
	const [rows, promotions, waiting] = await Promise.all([
		all<KeptRow>('rows'),
		all<KeptPromotion>('promotions'),
		all<WaitingChange>('waiting')
	]);
	return { rows, kept: promotions.map((p) => p.deliveryId), waiting };
}

export async function promotion(deliveryId: string): Promise<KeptPromotion | null> {
	if (!supported()) return null;
	const db = await open();
	const found = await result(
		db.transaction('promotions').objectStore('promotions').get(deliveryId) as IDBRequest<
			KeptPromotion | undefined
		>
	);
	return found ?? null;
}

// Nothing is kept until the store knows whose inbox it is.
let claimed: Promise<void> | null = null;

/**
 * Makes the store `owner`'s. When it held someone else's inbox, that is wiped first, with the
 * worker's cached pages. Until this has run, nothing new is kept.
 */
export function claim(owner: string): Promise<void> {
	if (!supported()) return Promise.resolve();
	claimed = (async () => {
		const db = await open();
		const current = await result(
			db.transaction('meta').objectStore('meta').get('owner') as IDBRequest<
				{ key: string; value: string } | undefined
			>
		);
		if (current?.value === owner) return;
		if (current) await clearAll({ stopKeeping: false });
		await write(['meta'], (s) => s.meta.put({ key: 'owner', value: owner }));
	})();
	return claimed;
}

/** Whether keeping is allowed now: the store has an owner. */
async function owned() {
	if (!supported() || !claimed) return false;
	await claimed;
	return true;
}

/** When the device last checked its kept promotions with the server (`stillHere`). */
export async function checkedAt(): Promise<number> {
	if (!supported()) return 0;
	const db = await open();
	const found = await result(
		db.transaction('meta').objectStore('meta').get('checkedAt') as IDBRequest<
			{ key: string; value: number } | undefined
		>
	);
	return found?.value ?? 0;
}

export async function markChecked(): Promise<void> {
	if (await owned())
		await write(['meta'], (s) => s.meta.put({ key: 'checkedAt', value: Date.now() }));
}

/** Keeps the latest copy of list rows, and drops the oldest past the limit. */
export async function keepRows(rows: readonly KeptRow[]): Promise<void> {
	if (rows.length === 0 || !(await owned())) return;
	// Rows with a change waiting keep the change on top of what the server sent.
	const waiting = await all<WaitingChange>('waiting');
	await write(['rows'], (s) => {
		for (const row of rows) {
			const pending = waiting.filter((w) => w.deliveryId === row._id);
			const next = keptRow(row);
			for (const w of pending) next[w.field] = w.value;
			s.rows.put(next);
		}
	});
	const [kept, promotions] = await Promise.all([
		all<KeptRow>('rows'),
		all<KeptPromotion>('promotions')
	]);
	const drop = rowOverflow(kept, new Set(promotions.map((p) => p.deliveryId)));
	if (drop.length) await write(['rows'], (s) => drop.forEach((id) => s.rows.delete(id)));
}

/** Keeps a promotion opened online, with its row, so it opens offline. */
export async function keepPromotion(row: KeptRow, html: string, css: string): Promise<void> {
	if (!(await owned())) return;
	await write(['promotions', 'rows'], (s) => {
		s.promotions.put({
			deliveryId: row._id,
			html,
			css,
			savedAt: Date.now()
		} satisfies KeptPromotion);
		s.rows.put(keptRow(row));
	});
	const drop = overflow(await all<KeptPromotion>('promotions'));
	if (drop.length)
		await write(['promotions'], (s) => drop.forEach((id) => s.promotions.delete(id)));
}

/** Drops everything kept for promotions the caller can no longer read. */
export async function forgetDeliveries(deliveryIds: readonly string[]): Promise<void> {
	if (!supported() || deliveryIds.length === 0) return;
	const waiting = await all<WaitingChange>('waiting');
	await write(['rows', 'promotions', 'waiting'], (s) => {
		for (const id of deliveryIds) {
			s.rows.delete(id);
			s.promotions.delete(id);
		}
		for (const w of waiting) if (deliveryIds.includes(w.deliveryId)) s.waiting.delete(w.key);
	});
}

/** IDs of every row and promotion kept, to check against the server. */
export async function keptIds(): Promise<string[]> {
	if (!supported()) return [];
	const [rows, promotions] = await Promise.all([
		all<KeptRow>('rows'),
		all<KeptPromotion>('promotions')
	]);
	return [...new Set([...rows.map((r) => r._id), ...promotions.map((p) => p.deliveryId)])];
}

/**
 * A change made offline: applied to the kept row at once, and kept until it is sent. `server` is
 * the row as the server last had it, so undoing a change before it syncs sends nothing.
 */
export async function changeOffline(deliveryId: string, change: Change): Promise<void> {
	if (!supported()) return;
	const [rows, waiting] = await Promise.all([all<KeptRow>('rows'), all<WaitingChange>('waiting')]);
	const row = rows.find((r) => r._id === deliveryId);
	if (!row) return;
	// The server's value is the row's, minus anything already waiting on it.
	const serverValue = (id: string, field: keyof Change) => {
		if (id !== deliveryId) return undefined;
		const pending = waiting.find((w) => w.deliveryId === id && w.field === field);
		return pending ? !pending.value : row[field];
	};
	const merged = mergeWaiting(waiting, waitingFor(deliveryId, change), serverValue);
	await write(['rows', 'waiting'], (s) => {
		s.rows.put({ ...row, ...change });
		s.waiting.clear();
		for (const w of merged) s.waiting.put(w);
	});
}

/** Changes sent: no longer waiting. */
export async function sent(keys: readonly string[]): Promise<void> {
	if (!supported() || keys.length === 0) return;
	await write(['waiting'], (s) => keys.forEach((k) => s.waiting.delete(k)));
}

export async function waiting(): Promise<WaitingChange[]> {
	return supported() ? all<WaitingChange>('waiting') : [];
}

async function clearAll({ stopKeeping = true } = {}) {
	// Signing out stops keeping until the next person claims the store.
	if (stopKeeping) claimed = null;
	await write(['meta', 'rows', 'promotions', 'waiting'], (s) => {
		s.meta.clear();
		s.rows.clear();
		s.promotions.clear();
		s.waiting.clear();
	});
	if (typeof caches !== 'undefined') {
		await Promise.all(workerCaches.map((c) => caches.delete(c)));
	}
}

/** Wipes this device's copy, before signing out. */
export async function forgetThisDevice(): Promise<void> {
	if (!supported()) return;
	try {
		await clearAll();
	} catch (error) {
		console.error('Could not clear the offline copy', error);
	}
}
