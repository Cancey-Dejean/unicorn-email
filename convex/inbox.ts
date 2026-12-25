import {
	paginationOptsValidator,
	paginationResultValidator,
	type IndexRange,
	type OrderedQuery
} from 'convex/server';
import { ConvexError, v, type Infer } from 'convex/values';
import type { DataModel, Doc, Id } from './_generated/dataModel';
import { mutation, query, type QueryCtx } from './_generated/server';
import { isReportReason, maxReportNoteLength } from './lib/adminReasons';
import { getUser, requireIdentity, requireUser } from './lib/auth';
import { caseForReport } from './lib/reportCases';
import { bump } from './lib/promotionStats';
import { change as countsChange, inboxChanged, noCounts, visibleCounts } from './lib/inboxCounts';
import { spendRate } from './lib/rateLimits';
import { withoutTakenDown } from './promotions';
import { ownLabel } from './labels';
import { shownRevision } from './lib/updates';
import { inFolder as belongsIn } from './lib/organize';
import { inboxFolder } from './schema';
import { contentLinkResult, linkExpiry, signedContentLink } from './lib/contentLinks';
import { registry } from '../lib/interactive/registry';
import { signedInteractiveLink } from './lib/interactiveLinks';

// The subscriber inbox (issue 37). Every function works only on the caller's own deliveries:
// a delivery ID belonging to someone else behaves exactly like one that doesn't exist. What a
// delivery shows is always resolved from the delivery row; no function takes a revision or
// artifact ID (PLAN.md, "Authorization rules" 4). A delivery of a promotion taken down (issue 54)
// is kept but shows nowhere, so a page can hold fewer rows than asked for.

export const folder = inboxFolder;
type Folder = Infer<typeof folder>;

/** Filters beside the folder (issue 72): a label of the caller's, and unread only. */
const filters = {
	publisherId: v.optional(v.id('publishers')),
	labelId: v.optional(v.id('labels')),
	unread: v.optional(v.boolean())
};

/** An empty page, for a caller with nothing to list. */
const noPage = { page: [], isDone: true, continueCursor: '' };

/** A delivery as a list row shows it. */
const row = v.object({
	_id: v.id('inboxDeliveries'),
	publisherId: v.id('publishers'),
	publisherName: v.string(),
	/** Whether the publisher is verified now (issue 65), for the mark beside its name. */
	publisherVerified: v.boolean(),
	title: v.string(),
	preheader: v.string(),
	receivedAt: v.number(),
	read: v.boolean(),
	favorite: v.boolean(),
	archived: v.boolean(),
	/** The caller deleted it: it is only in Deleted, until they restore it or delete it permanently. */
	deleted: v.boolean(),
	/** A test send from the caller's own publisher (issue 50). */
	test: v.boolean(),
	/** The caller's labels on it (issue 72). */
	labelIds: v.array(v.id('labels'))
});

function toRow(
	d: Doc<'inboxDeliveries'>,
	verified: ReadonlySet<Id<'publishers'>>,
	labelIds: Id<'labels'>[]
): Infer<typeof row> {
	return {
		_id: d._id,
		publisherId: d.publisherId,
		publisherName: d.publisherName,
		publisherVerified: verified.has(d.publisherId),
		title: d.title,
		preheader: d.preheader,
		receivedAt: d.receivedAt,
		read: d.read,
		favorite: d.favorite,
		archived: d.archived,
		deleted: d.hidden,
		test: d.test === true,
		labelIds
	};
}

/** Which of the deliveries' publishers are verified, reading each publisher once. */
async function verifiedOf(ctx: QueryCtx, deliveries: Doc<'inboxDeliveries'>[]) {
	const verified = new Set<Id<'publishers'>>();
	for (const publisherId of new Set(deliveries.map((d) => d.publisherId))) {
		const publisher = await ctx.db.get(publisherId);
		if (publisher?.verifiedAt !== undefined) verified.add(publisherId);
	}
	return verified;
}

/** The labels on a delivery. */
async function labelIdsOf(ctx: QueryCtx, deliveryId: Id<'inboxDeliveries'>) {
	const rows = await ctx.db
		.query('deliveryLabels')
		.withIndex('by_delivery', (q) => q.eq('deliveryId', deliveryId))
		.collect();
	return rows.map((r) => r.labelId);
}

/** Rows for deliveries, each with whether its publisher is verified and its labels. */
async function toRows(ctx: QueryCtx, deliveries: Doc<'inboxDeliveries'>[]) {
	const verified = await verifiedOf(ctx, deliveries);
	return await Promise.all(
		deliveries.map(async (d) => toRow(d, verified, await labelIdsOf(ctx, d._id)))
	);
}

type Filters = {
	folder: Folder;
	publisherId?: Id<'publishers'>;
	labelId?: Id<'labels'>;
	unread?: boolean;
};

/** Whether a delivery passes the filters, for lists read some other way than its folder index. */
function passes(d: Doc<'inboxDeliveries'>, { folder, publisherId, unread }: Filters) {
	return (
		belongsIn(d, folder) &&
		(publisherId === undefined || d.publisherId === publisherId) &&
		(!unread || !d.read)
	);
}

/** Of these deliveries, the ones with the label. */
async function withLabel(
	ctx: QueryCtx,
	deliveries: Doc<'inboxDeliveries'>[],
	labelId: Id<'labels'>
) {
	const labelled = await Promise.all(
		deliveries.map(async (d) => (await labelIdsOf(ctx, d._id)).includes(labelId))
	);
	return deliveries.filter((_, i) => labelled[i]);
}

/**
 * The caller's delivery, or null when it is someone else's or doesn't exist. One they deleted
 * is still theirs, to read or restore. Takes any string, as the reader's comes from the URL: one that isn't a delivery ID is simply not found.
 */
async function ownDelivery(
	ctx: QueryCtx,
	subscriberId: Id<'users'>,
	deliveryId: string
): Promise<Doc<'inboxDeliveries'> | null> {
	const id = ctx.db.normalizeId('inboxDeliveries', deliveryId);
	const delivery = id && (await ctx.db.get(id));
	if (delivery === null || delivery.subscriberId !== subscriberId) return null;
	return delivery;
}

/** Deliveries received at or after (`from: 'newer'`) or at or before (`'older'`) `at`. */
type Around = { from: 'newer' | 'older'; at: number };

/**
 * The caller's deliveries in a folder, newest first, optionally from one publisher only. Each
 * folder reads its own index. With a publisher, Inbox and Archive read the publisher index,
 * Unread filters within it, and Favorites filters the caller's favorites by publisher. With
 * `around`, only those received from a time on, oldest first for `'newer'`.
 */
function inFolder(
	ctx: QueryCtx,
	subscriberId: Id<'users'>,
	folder: Folder,
	publisherId: Id<'publishers'> | undefined,
	around?: Around
): OrderedQuery<DataModel['inboxDeliveries']> {
	const deliveries = ctx.db.query('inboxDeliveries');
	const archived = folder === 'archive';
	const order = around?.from === 'newer' ? 'asc' : 'desc';
	// Every folder index ends with `receivedAt`, after the equalities.
	const bounded = (
		range: IndexRange & {
			gte(field: 'receivedAt', value: number): IndexRange;
			lte(field: 'receivedAt', value: number): IndexRange;
		}
	): IndexRange =>
		around === undefined
			? range
			: around.from === 'newer'
				? range.gte('receivedAt', around.at)
				: range.lte('receivedAt', around.at);

	if (folder === 'deleted') {
		const deleted = deliveries
			.withIndex('by_subscriber_hidden', (q) =>
				bounded(q.eq('subscriberId', subscriberId).eq('hidden', true))
			)
			.order(order);
		if (publisherId === undefined) return deleted;
		return deleted.filter((q) => q.eq(q.field('publisherId'), publisherId));
	}
	if (folder === 'favorites') {
		// Favorites span Inbox and Archive, so the publisher filter runs within the caller's
		// favorites to keep them newest first.
		const favorites = deliveries
			.withIndex('by_subscriber_favorite', (q) =>
				bounded(q.eq('subscriberId', subscriberId).eq('hidden', false).eq('favorite', true))
			)
			.order(order);
		if (publisherId === undefined) return favorites;
		return favorites.filter((q) => q.eq(q.field('publisherId'), publisherId));
	}
	if (publisherId !== undefined) {
		const fromPublisher = deliveries
			.withIndex('by_subscriber_publisher', (q) =>
				bounded(
					q
						.eq('subscriberId', subscriberId)
						.eq('publisherId', publisherId)
						.eq('hidden', false)
						.eq('archived', archived)
				)
			)
			.order(order);
		if (folder !== 'unread') return fromPublisher;
		return fromPublisher.filter((q) => q.eq(q.field('read'), false));
	}
	if (folder === 'unread') {
		return deliveries
			.withIndex('by_subscriber_unread', (q) =>
				bounded(
					q
						.eq('subscriberId', subscriberId)
						.eq('hidden', false)
						.eq('archived', false)
						.eq('read', false)
				)
			)
			.order(order);
	}
	return deliveries
		.withIndex('by_subscriber_archived', (q) =>
			bounded(q.eq('subscriberId', subscriberId).eq('hidden', false).eq('archived', archived))
		)
		.order(order);
}

/** One page of a folder, newest first, optionally from one publisher only. */
export const list = query({
	args: { folder, ...filters, paginationOpts: paginationOptsValidator },
	returns: paginationResultValidator(row),
	handler: async (ctx, { paginationOpts, ...view }) => {
		await requireIdentity(ctx);
		// Signed in, but `users.ensureUser` hasn't created their row yet: nothing to show.
		const user = await getUser(ctx);
		if (user === null) return noPage;
		if (view.labelId !== undefined) {
			// A label's promotions, newest first, kept to the folder and filters: a page can hold
			// fewer rows than asked for. Someone else's label shows nothing.
			if ((await ownLabel(ctx, user._id, view.labelId)) === null) return noPage;
			const page = await ctx.db
				.query('deliveryLabels')
				.withIndex('by_label', (q) => q.eq('labelId', view.labelId!))
				.order('desc')
				.paginate(paginationOpts);
			const deliveries = await Promise.all(page.page.map((r) => ctx.db.get(r.deliveryId)));
			const kept = deliveries.filter(
				(d): d is Doc<'inboxDeliveries'> =>
					d !== null && d.subscriberId === user._id && passes(d, view)
			);
			return { ...page, page: await toRows(ctx, await withoutTakenDown(ctx, kept)) };
		}
		let listed = inFolder(ctx, user._id, view.folder, view.publisherId);
		if (view.unread && view.folder !== 'unread') {
			listed = listed.filter((q) => q.eq(q.field('read'), false));
		}
		const page = await listed.paginate(paginationOpts);
		return { ...page, page: await toRows(ctx, await withoutTakenDown(ctx, page.page)) };
	}
});

/**
 * How many of the caller's deliveries each folder holds, for the folder tabs. Read from the counts
 * kept as deliveries change (issue 80), less taken-down promotions: see `lib/inboxCounts.ts`.
 */
export const counts = query({
	args: {},
	returns: v.object({
		inbox: v.number(),
		unread: v.number(),
		favorites: v.number(),
		archive: v.number(),
		deleted: v.number()
	}),
	handler: async (ctx) => {
		await requireIdentity(ctx);
		// Signed in, but `users.ensureUser` hasn't created their row yet: nothing to show.
		const user = await getUser(ctx);
		if (user === null) return noCounts;
		return await visibleCounts(ctx, user._id);
	}
});

/** How many deliveries the reader counts past to place one, before it stops saying "3 of 8". */
export const maxPlace = 1000;

const newestFirst = (a: Doc<'inboxDeliveries'>, b: Doc<'inboxDeliveries'>) =>
	b.receivedAt - a.receivedAt || b._creationTime - a._creationTime;

/**
 * Where a delivery sits in a folder, for the reader's "3 of 8" and previous / next. A delivery
 * that has just left the folder (Unread, once opening marks it read) keeps the place it had, so
 * paging carries on from it. Null when the delivery isn't the caller's to read.
 *
 * Previous and next are read from the folder's index on either side of the delivery (issue 80),
 * so they work in an inbox of any size. Its place is counted up to `maxPlace` deliveries in; past
 * that, `position` is null. `total` is the folder's stored count, or for a filtered view counted
 * the same way, null past `maxPlace`.
 */
export const neighbors = query({
	args: { deliveryId: v.string(), folder, ...filters },
	returns: v.union(
		v.null(),
		v.object({
			position: v.union(v.number(), v.null()),
			total: v.union(v.number(), v.null()),
			previousId: v.union(v.id('inboxDeliveries'), v.null()),
			nextId: v.union(v.id('inboxDeliveries'), v.null())
		})
	),
	handler: async (ctx, { deliveryId, ...view }) => {
		const { folder, publisherId } = view;
		await requireIdentity(ctx);
		// Signed in, but `users.ensureUser` hasn't created their row yet: nothing to show.
		const user = await getUser(ctx);
		if (user === null) return null;
		const current = await ownDelivery(ctx, user._id, deliveryId);
		if (current === null) return null;
		if ((await withoutTakenDown(ctx, [current])).length === 0) return null;
		if (view.labelId !== undefined) {
			if ((await ownLabel(ctx, user._id, view.labelId)) === null) return null;
			return await placeInLabel(ctx, user._id, current, { ...view, labelId: view.labelId });
		}

		const removed = new Map<Id<'promotions'>, boolean>();
		const shown = async (d: Doc<'inboxDeliveries'>) => {
			if (view.unread && d.read) return false;
			let taken = removed.get(d.promotionId);
			if (taken === undefined) {
				taken = (await ctx.db.get(d.promotionId))?.status === 'removed';
				removed.set(d.promotionId, taken);
			}
			return !taken;
		};
		const newer = (d: Doc<'inboxDeliveries'>) => newestFirst(d, current) < 0;
		const older = (d: Doc<'inboxDeliveries'>) => newestFirst(d, current) > 0;
		const at = current.receivedAt;

		// Newer ones, nearest first: the one above it, and how many are above it.
		let previousId: Id<'inboxDeliveries'> | null = null;
		let above = 0;
		for await (const d of inFolder(ctx, user._id, folder, publisherId, { from: 'newer', at })) {
			if (!newer(d) || !(await shown(d))) continue;
			previousId ??= d._id;
			if (++above > maxPlace) break;
		}
		// Older ones, nearest first: the one below it, and for a filtered view how many.
		const filtered = publisherId !== undefined || view.unread === true;
		let nextId: Id<'inboxDeliveries'> | null = null;
		let below = 0;
		for await (const d of inFolder(ctx, user._id, folder, publisherId, { from: 'older', at })) {
			if (!older(d) || !(await shown(d))) continue;
			nextId ??= d._id;
			if (!filtered || ++below > maxPlace) break;
		}

		let total: number | null;
		if (filtered) {
			total = above > maxPlace || below > maxPlace ? null : above + below + 1;
		} else {
			// The stored count, plus this one if it has just left the folder.
			total = (await visibleCounts(ctx, user._id))[folder] + (passes(current, view) ? 0 : 1);
		}
		return { position: above > maxPlace ? null : above + 1, total, previousId, nextId };
	}
});

/**
 * `neighbors` within a label: the label's deliveries are few enough to place in memory, as they
 * are labelled one action at a time.
 */
async function placeInLabel(
	ctx: QueryCtx,
	subscriberId: Id<'users'>,
	current: Doc<'inboxDeliveries'>,
	view: Filters & { labelId: Id<'labels'> }
) {
	const labelled = await ctx.db
		.query('deliveryLabels')
		.withIndex('by_label', (q) => q.eq('labelId', view.labelId))
		.collect();
	const deliveries = await Promise.all(labelled.map((r) => ctx.db.get(r.deliveryId)));
	const items = (
		await withoutTakenDown(
			ctx,
			deliveries.filter(
				(d): d is Doc<'inboxDeliveries'> =>
					d !== null && d.subscriberId === subscriberId && passes(d, view)
			)
		)
	).sort(newestFirst);
	let index = items.findIndex((d) => d._id === current._id);
	const missing = index === -1;
	if (missing) {
		// Newest first, so its place is before the first older delivery.
		index = items.findIndex((d) => newestFirst(d, current) > 0);
		if (index === -1) index = items.length;
	}
	return {
		position: index + 1,
		total: items.length + (missing ? 1 : 0),
		previousId: items[index - 1]?._id ?? null,
		nextId: items[missing ? index : index + 1]?._id ?? null
	};
}

/** One page of the caller's deliveries in `folder` matching `text` in title or publisher. */
export const search = query({
	args: {
		text: v.string(),
		folder,
		...filters,
		paginationOpts: paginationOptsValidator
	},
	returns: paginationResultValidator(row),
	handler: async (ctx, { text, folder, publisherId, labelId, unread, paginationOpts }) => {
		await requireIdentity(ctx);
		// Signed in, but `users.ensureUser` hasn't created their row yet: nothing to show.
		const user = await getUser(ctx);
		if (user === null) return noPage;
		const page = await ctx.db
			.query('inboxDeliveries')
			.withSearchIndex('search_title_publisher', (q) => {
				let s = q.search('searchText', text).eq('subscriberId', user._id);
				s = s.eq('hidden', folder === 'deleted');
				if (publisherId !== undefined) s = s.eq('publisherId', publisherId);
				if (folder === 'favorites') s = s.eq('favorite', true);
				else if (folder !== 'deleted') s = s.eq('archived', folder === 'archive');
				return folder === 'unread' || unread ? s.eq('read', false) : s;
			})
			.paginate(paginationOpts);
		let found = page.page;
		if (labelId !== undefined) {
			if ((await ownLabel(ctx, user._id, labelId)) === null) return noPage;
			found = await withLabel(ctx, found, labelId);
		}
		return { ...page, page: await toRows(ctx, await withoutTakenDown(ctx, found)) };
	}
});

/**
 * A delivery and the content to render, for the reader. The revision and artifact are the
 * ones the delivery was sent with. Null when the delivery isn't the caller's to read. If its
 * promotion was taken down the caller is told so, and gets none of the content.
 */
export const get = query({
	args: { deliveryId: v.string() },
	returns: v.union(
		v.null(),
		v.object({ removed: v.literal(true) }),
		v.object({
			delivery: row,
			revisionNumber: v.number(),
			publishedAt: v.number(),
			/** When the publisher last updated it, if they have since it arrived (design 37). */
			updatedAt: v.optional(v.number()),
			/** The caller has reported this promotion. */
			reported: v.boolean(),
			html: v.string(),
			css: v.string()
		})
	),
	handler: async (ctx, { deliveryId }) => {
		await requireIdentity(ctx);
		// Signed in, but `users.ensureUser` hasn't created their row yet: nothing to show.
		const user = await getUser(ctx);
		if (user === null) return null;
		const delivery = await ownDelivery(ctx, user._id, deliveryId);
		if (delivery === null) return null;
		if ((await withoutTakenDown(ctx, [delivery])).length === 0) return { removed: true as const };
		const { revision, updatedAt } = await shownRevision(ctx, delivery);
		const artifact = revision && (await ctx.db.get(revision.artifactId));
		if (revision === null || artifact === null) return null;
		return {
			delivery: (await toRows(ctx, [delivery]))[0],
			revisionNumber: revision.number,
			publishedAt: revision.publishedAt,
			updatedAt,
			reported: (await existingReport(ctx, delivery.promotionId, user._id)) !== null,
			html: artifact.html,
			css: artifact.css
		};
	}
});

/** How many kept promotions a device can check at once (`stillHere`). */
export const maxStillHere = 700;

/**
 * Which of these deliveries a device should keep (issue 73): the caller's own, not deleted, and not
 * taken down. A device keeps promotions to read offline and drops the rest when it's back online,
 * so nothing removed stays readable there.
 */
export const stillHere = query({
	args: { deliveryIds: v.array(v.string()) },
	returns: v.array(v.id('inboxDeliveries')),
	handler: async (ctx, { deliveryIds }) => {
		await requireIdentity(ctx);
		if (deliveryIds.length > maxStillHere) {
			throw new ConvexError({ code: 'TOO_MANY', message: 'Too many promotions to check.' });
		}
		const user = await getUser(ctx);
		if (user === null) return [];
		const found: Doc<'inboxDeliveries'>[] = [];
		for (const id of new Set(deliveryIds)) {
			const delivery = await ownDelivery(ctx, user._id, id);
			if (delivery && !delivery.hidden) found.push(delivery);
		}
		return (await withoutTakenDown(ctx, found)).map((d) => d._id);
	}
});

/**
 * A signed link to the delivery's promotion on the content origin (issue 61), for `window`, the
 * hour on the caller's device (see `linkExpiry`). Null when the delivery isn't the caller's to
 * read, its promotion was taken down, the window isn't current or the deployment has no signing
 * secret; the reader then renders the content from `get` in place.
 */
export const contentLink = query({
	args: { deliveryId: v.string(), window: v.number() },
	returns: contentLinkResult,
	handler: async (ctx, { deliveryId, window }) => {
		await requireIdentity(ctx);
		const expires = linkExpiry(window, Date.now());
		const user = await getUser(ctx);
		if (expires === null || user === null) return null;
		const delivery = await ownDelivery(ctx, user._id, deliveryId);
		if (delivery === null || (await withoutTakenDown(ctx, [delivery])).length === 0) return null;
		const { revision } = await shownRevision(ctx, delivery);
		if (revision === null) return null;
		return signedContentLink(ctx, {
			promotionId: delivery.promotionId,
			artifactId: revision.artifactId,
			expires
		});
	}
});

/**
 * A signed link to the delivery's interactive version on the frames server (ADR-004, issue 76),
 * after the same checks as `contentLink`. Null when there's none to show (`signedInteractiveLink`
 * says when); the reader then shows the static version as usual.
 */
export const interactiveLink = query({
	args: { deliveryId: v.string(), window: v.number() },
	returns: contentLinkResult,
	handler: async (ctx, { deliveryId, window }) => {
		await requireIdentity(ctx);
		const expires = linkExpiry(window, Date.now());
		const user = await getUser(ctx);
		if (expires === null || user === null) return null;
		const delivery = await ownDelivery(ctx, user._id, deliveryId);
		if (delivery === null || (await withoutTakenDown(ctx, [delivery])).length === 0) return null;
		const { revision } = await shownRevision(ctx, delivery);
		if (revision === null) return null;
		return signedInteractiveLink(ctx, { promotionId: delivery.promotionId, revision, expires });
	}
});

/**
 * An interactive promotion the caller is reading reported an engagement event over the bridge
 * (ADR-004, issue 76). Counted once per delivery and event name, and only for an event one of the
 * revision's components may report, so the frame can't count anything its components weren't
 * reviewed to report. Test sends aren't counted. Anything that doesn't qualify is dropped
 * quietly, as the bridge drops a message it doesn't accept.
 */
export const engaged = mutation({
	args: { deliveryId: v.string(), event: v.string() },
	returns: v.null(),
	handler: async (ctx, { deliveryId, event }) => {
		const user = await requireUser(ctx);
		const delivery = await ownDelivery(ctx, user._id, deliveryId);
		if (delivery === null || delivery.test || delivery.campaignId === undefined) return null;
		if ((await withoutTakenDown(ctx, [delivery])).length === 0) return null;
		const { revision } = await shownRevision(ctx, delivery);
		const artifact = revision?.interactiveArtifactId
			? await ctx.db.get(revision.interactiveArtifactId)
			: null;
		const allowed = (artifact?.manifest ?? []).some((component) =>
			registry.some(
				(entry) =>
					entry.name === component.name &&
					entry.version === component.version &&
					!entry.withdrawn &&
					entry.engagement.includes(event)
			)
		);
		if (!allowed) return null;
		const already = await ctx.db
			.query('promotionEngagements')
			.withIndex('by_delivery_event', (q) => q.eq('deliveryId', delivery._id).eq('event', event))
			.first();
		if (already) return null;
		await ctx.db.insert('promotionEngagements', {
			deliveryId: delivery._id,
			promotionId: delivery.promotionId,
			event
		});
		const count = await ctx.db
			.query('engagementCounts')
			.withIndex('by_promotion_event', (q) =>
				q.eq('promotionId', delivery.promotionId).eq('event', event)
			)
			.unique();
		if (count) await ctx.db.patch(count._id, { count: count.count + 1 });
		else
			await ctx.db.insert('engagementCounts', {
				promotionId: delivery.promotionId,
				publisherId: delivery.publisherId,
				event,
				count: 1
			});
		return null;
	}
});

/** The subscriber's report of the promotion, if they have made one. */
function existingReport(ctx: QueryCtx, promotionId: Id<'promotions'>, reporterId: Id<'users'>) {
	return ctx.db
		.query('promotionReports')
		.withIndex('by_promotion_reporter', (q) =>
			q.eq('promotionId', promotionId).eq('reporterId', reporterId)
		)
		.first();
}

/**
 * Reports a promotion the caller received, with one of `reportReasons` and an optional note.
 * Reporting it again changes nothing, so a promotion's count is of people. A test send is the
 * caller's own, and one taken down is already dealt with: neither can be reported. New reports
 * are limited per subscriber (`RATE_LIMITED`).
 */
export const report = mutation({
	args: { deliveryId: v.string(), reason: v.string(), note: v.optional(v.string()) },
	returns: v.null(),
	handler: async (ctx, { deliveryId, reason, note }) => {
		const user = await requireUser(ctx);
		if (!isReportReason(reason)) throw new ConvexError({ code: 'INVALID_REASON' });
		const trimmed = note?.trim() || undefined;
		if (trimmed !== undefined && trimmed.length > maxReportNoteLength) {
			throw new ConvexError({ code: 'NOTE_TOO_LONG' });
		}
		const delivery = await ownDelivery(ctx, user._id, deliveryId);
		if (delivery === null || delivery.test) throw new ConvexError({ code: 'NOT_FOUND' });
		if ((await withoutTakenDown(ctx, [delivery])).length === 0) {
			throw new ConvexError({ code: 'NOT_FOUND' });
		}
		if ((await existingReport(ctx, delivery.promotionId, user._id)) !== null) return null;
		await spendRate(ctx, 'report', user._id);
		const { revision } = await shownRevision(ctx, delivery);
		// Minor ones are the brand's to answer first (design 38).
		const caseId = await caseForReport(ctx, { ...delivery, reason });
		await ctx.db.insert('promotionReports', {
			caseId,
			promotionId: delivery.promotionId,
			publisherId: delivery.publisherId,
			reporterId: user._id,
			revisionId: revision?._id ?? delivery.revisionId,
			reason,
			note: trimmed
		});
		return null;
	}
});

/** Most deliveries one `update` call may change, so a bulk action stays one small transaction. */
export const maxUpdate = 100;

/**
 * Sets read, favorite, archived or hidden (deleted) on some of the caller's deliveries, for the reader
 * and the list's bulk actions. Throws `NOT_FOUND`, changing nothing, if any ID isn't the
 * caller's. Deleting moves a delivery to Deleted and out of every other folder;
 * restoring it puts it back where it was, with its flags as they were.
 */
export const update = mutation({
	args: {
		deliveryIds: v.array(v.id('inboxDeliveries')),
		read: v.optional(v.boolean()),
		favorite: v.optional(v.boolean()),
		archived: v.optional(v.boolean()),
		hidden: v.optional(v.boolean())
	},
	returns: v.null(),
	handler: async (ctx, { deliveryIds, ...change }) => {
		const user = await requireUser(ctx);
		if (deliveryIds.length > maxUpdate) throw new ConvexError({ code: 'TOO_MANY' });
		const deliveries = await Promise.all(deliveryIds.map((id) => ownDelivery(ctx, user._id, id)));
		if (deliveries.includes(null)) throw new ConvexError({ code: 'NOT_FOUND' });
		// Only the flags passed, so an omitted one is left as it is.
		const patch = Object.fromEntries(
			Object.entries(change).filter(([, value]) => value !== undefined)
		);
		for (const delivery of deliveries as Doc<'inboxDeliveries'>[]) {
			await ctx.db.patch(delivery._id, patch);
			await inboxChanged(ctx, user._id, countsChange(delivery, { ...delivery, ...patch }));
			// The publisher's favorites total (issue 67) follows each change, up or down.
			if (change.favorite !== undefined && change.favorite !== delivery.favorite) {
				await bump(ctx, delivery, 'favorited', change.favorite ? 1 : -1);
			}
		}
		return null;
	}
});

/**
 * Permanently deletes some of the caller's deliveries, which must already be in Deleted: the rows,
 * their labels and what they reported go, and nothing brings them back. Throws `NOT_FOUND` or
 * `NOT_DELETED`, changing nothing, if any isn't the caller's or isn't in Deleted. The publisher's
 * totals stay, as they are of what happened, except favorites, which are of what is starred now.
 * A report they made stays with the promotion.
 */
export const erase = mutation({
	args: { deliveryIds: v.array(v.id('inboxDeliveries')) },
	returns: v.null(),
	handler: async (ctx, { deliveryIds }) => {
		const user = await requireUser(ctx);
		if (deliveryIds.length > maxUpdate) throw new ConvexError({ code: 'TOO_MANY' });
		const deliveries: Doc<'inboxDeliveries'>[] = [];
		for (const id of new Set(deliveryIds)) {
			const delivery = await ownDelivery(ctx, user._id, id);
			if (delivery === null) throw new ConvexError({ code: 'NOT_FOUND' });
			if (!delivery.hidden) throw new ConvexError({ code: 'NOT_DELETED' });
			deliveries.push(delivery);
		}
		for (const delivery of deliveries) {
			const labels = await ctx.db
				.query('deliveryLabels')
				.withIndex('by_delivery', (q) => q.eq('deliveryId', delivery._id))
				.collect();
			for (const label of labels) await ctx.db.delete(label._id);
			const engagements = await ctx.db
				.query('promotionEngagements')
				.withIndex('by_delivery_event', (q) => q.eq('deliveryId', delivery._id))
				.collect();
			for (const engagement of engagements) await ctx.db.delete(engagement._id);
			if (delivery.favorite) await bump(ctx, delivery, 'favorited', -1);

			// Still going out: remember, or the rest of the send would deliver it again.
			const campaign = delivery.campaignId && (await ctx.db.get(delivery.campaignId));
			if (campaign && campaign.status !== 'published' && campaign.status !== 'canceled') {
				await ctx.db.insert('erasedDeliveries', {
					campaignId: campaign._id,
					subscriberId: user._id
				});
			}
			await ctx.db.delete(delivery._id);
			await inboxChanged(ctx, user._id, countsChange(delivery, null));
		}
		return null;
	}
});

/**
 * The caller opened a delivery in the reader, or full screen (issue 67). The first of each is
 * recorded once, for the publisher's totals; marking read from the list isn't an open.
 */
export const opened = mutation({
	args: { deliveryId: v.id('inboxDeliveries'), fullScreen: v.optional(v.boolean()) },
	returns: v.null(),
	handler: async (ctx, { deliveryId, fullScreen }) => {
		const user = await requireUser(ctx);
		const delivery = await ownDelivery(ctx, user._id, deliveryId);
		if (delivery === null) throw new ConvexError({ code: 'NOT_FOUND' });
		const now = Date.now();
		const patch: Partial<Doc<'inboxDeliveries'>> = {};
		if (delivery.openedAt === undefined) {
			patch.openedAt = now;
			await bump(ctx, delivery, 'opened', 1);
		}
		if (fullScreen && delivery.expandedAt === undefined) {
			patch.expandedAt = now;
			await bump(ctx, delivery, 'expanded', 1);
		}
		if (Object.keys(patch).length) await ctx.db.patch(delivery._id, patch);
		return null;
	}
});
