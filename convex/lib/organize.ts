// Limits and helpers for inbox organization (issue 72): labels, saved views and mute.
import { ConvexError, type Infer } from 'convex/values';
import type { Doc } from '../_generated/dataModel';
import type { inboxFolder, labelColor } from '../schema';

export type LabelColor = Infer<typeof labelColor>;
export type InboxFolder = Infer<typeof inboxFolder>;

/** In the order new labels take them. */
export const labelColors: LabelColor[] = ['sky', 'amber', 'rose', 'emerald', 'violet', 'stone'];

export const maxLabels = 50;
export const maxLabelName = 30;
/** Most labels on one promotion. */
export const maxLabelsPerDelivery = 20;
export const maxViews = 20;
export const maxViewName = 40;
export const maxViewSearch = 200;

/** A name trimmed and checked: throws `INVALID_NAME` if empty or longer than `max`. */
export function cleanName(name: string, max: number) {
	const trimmed = name.trim().replace(/\s+/g, ' ');
	if (!trimmed || trimmed.length > max) throw new ConvexError({ code: 'INVALID_NAME', max });
	return trimmed;
}

/** Whether a delivery belongs in a folder, as the folder indexes in `inbox.ts` decide. */
export function inFolder(d: Doc<'inboxDeliveries'>, folder: InboxFolder) {
	// Deleted ones are in Deleted and nowhere else.
	if (d.hidden || folder === 'deleted') return d.hidden && folder === 'deleted';
	switch (folder) {
		case 'inbox':
			return !d.archived;
		case 'unread':
			return !d.archived && !d.read;
		case 'favorites':
			return d.favorite;
		case 'archive':
			return d.archived;
	}
}
