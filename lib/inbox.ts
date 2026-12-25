import type { Id } from '@/convex/_generated/dataModel';

// The inbox's view state lives in the URL: the folder, search text and filters travel
// from the list to both readers and back, so each screen restores what the other was showing.

export const folders = [
	{ value: 'inbox', label: 'Inbox' },
	{ value: 'unread', label: 'Unread' },
	{ value: 'favorites', label: 'Favorites' },
	{ value: 'archive', label: 'Archive' },
	{ value: 'deleted', label: 'Deleted' }
] as const;
export type Folder = (typeof folders)[number]['value'];

export const isFolder = (value: unknown): value is Folder => folders.some((f) => f.value === value);

export type InboxView = {
	folder: Folder;
	/** Search text, trimmed. Empty when not searching. */
	q: string;
	publisherId?: Id<'publishers'>;
	/** Only promotions with this label of the subscriber's (issue 72). */
	labelId?: Id<'labels'>;
	/** Only unread ones, in any folder (issue 72). */
	unread?: boolean;
};

/** Whether the view narrows its folder at all. */
export const isFiltered = (view: InboxView) =>
	Boolean(view.q || view.publisherId || view.labelId || view.unread);

/** The view's folder and filters, as the inbox queries take them. */
export const filtersOf = ({ folder, publisherId, labelId, unread }: InboxView) => ({
	folder,
	publisherId,
	labelId,
	unread: unread || undefined
});

/** Whether two views show the same thing, as a saved view's tab decides it is the one open. */
export const sameView = (a: InboxView, b: InboxView) =>
	a.folder === b.folder &&
	a.q === b.q &&
	a.publisherId === b.publisherId &&
	a.labelId === b.labelId &&
	Boolean(a.unread) === Boolean(b.unread);

/** The view a URL's search params describe. Unknown values fall back to the plain Inbox. */
export function viewFrom(params: URLSearchParams): InboxView {
	const folder = params.get('folder');
	return {
		folder: isFolder(folder) ? folder : 'inbox',
		q: params.get('q')?.trim() ?? '',
		publisherId: (params.get('publisher') as Id<'publishers'> | null) ?? undefined,
		labelId: (params.get('label') as Id<'labels'> | null) ?? undefined,
		unread: params.get('unread') === '1' || undefined
	};
}

/** The view as a query string, `?…` or empty, leaving out defaults. */
export function viewQuery({ folder, q, publisherId, labelId, unread }: InboxView): string {
	const params = new URLSearchParams();
	if (folder !== 'inbox') params.set('folder', folder);
	if (q) params.set('q', q);
	if (publisherId) params.set('publisher', publisherId);
	if (labelId) params.set('label', labelId);
	if (unread) params.set('unread', '1');
	const query = params.toString();
	return query ? `?${query}` : '';
}

export const inboxHref = (view: InboxView) => `/inbox${viewQuery(view)}`;

/** The reading pane: the promotion in a sheet over the list. */
export const paneHref = (deliveryId: string, view: InboxView) =>
	`/inbox/${deliveryId}${viewQuery(view)}`;

/** The immersive reader: the same promotion full screen. */
export const expandHref = (deliveryId: string, view: InboxView) =>
	`/inbox/${deliveryId}/expand${viewQuery(view)}`;

/** "Promotion from Alder & Oak: The Autumn Table…", the accessible name for a promotion frame. */
export const frameTitle = (delivery: { publisherName: string; title: string }) =>
	`Promotion from ${delivery.publisherName}: ${delivery.title}`;

/** Up to two initials for a publisher's avatar: "Alder & Oak" is "AO". */
export function initials(name: string) {
	const words = name.split(/\s+/).filter((word) => /^\p{L}/u.test(word));
	return words
		.slice(0, 2)
		.map((word) => word[0].toUpperCase())
		.join('');
}

const time = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });
const day = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const dayAndYear = new Intl.DateTimeFormat('en', {
	month: 'short',
	day: 'numeric',
	year: 'numeric'
});

/** When a promotion arrived, as the list shows it: "10:24 AM", "Yesterday", "Oct 8". */
export function formatReceived(receivedAt: number, now = Date.now()) {
	const received = new Date(receivedAt);
	const today = new Date(now);
	const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
	if (receivedAt >= startOfToday) return time.format(received);
	if (receivedAt >= startOfToday - 86_400_000) return 'Yesterday';
	return received.getFullYear() === today.getFullYear()
		? day.format(received)
		: dayAndYear.format(received);
}

/** When it arrived and, if its publisher has updated it since, when that was: "Oct 8 · Updated Oct 10". */
export function receivedAndUpdated(receivedAt: number, updatedAt?: number, now = Date.now()) {
	const received = formatReceived(receivedAt, now);
	return updatedAt === undefined
		? received
		: `${received} · Updated ${formatReceived(updatedAt, now).replace('Yesterday', 'yesterday')}`;
}
