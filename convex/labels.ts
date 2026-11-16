import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import {
	internalMutation,
	mutation,
	query,
	type MutationCtx,
	type QueryCtx
} from './_generated/server';
import { getUser, requireIdentity, requireUser } from './lib/auth';
import {
	cleanName,
	labelColors,
	maxLabelName,
	maxLabels,
	maxLabelsPerDelivery
} from './lib/organize';
import { labelColor } from './schema';

// A subscriber's labels for promotions in their inbox (issue 72). Every function works only on
// the caller's own labels and deliveries: someone else's behaves exactly like one that doesn't
// exist. Labelling never moves a promotion between folders.

const label = v.object({ _id: v.id('labels'), name: v.string(), color: labelColor });

/** Most deliveries one `apply` call may label, as `inbox.update`. */
export const maxApply = 100;
/** How many delivery labels one `remove` deletes before handing the rest to a scheduled run. */
const removeBatch = 200;

/** The caller's label, or null when it is someone else's or doesn't exist. */
export async function ownLabel(
	ctx: QueryCtx,
	userId: Id<'users'>,
	labelId: string
): Promise<Doc<'labels'> | null> {
	const id = ctx.db.normalizeId('labels', labelId);
	const found = id && (await ctx.db.get(id));
	return found && found.userId === userId ? found : null;
}

async function labelsOf(ctx: QueryCtx, userId: Id<'users'>) {
	return await ctx.db
		.query('labels')
		.withIndex('by_user', (q) => q.eq('userId', userId))
		.collect();
}

/** Throws `DUPLICATE` if the caller already has a label by this name, ignoring case. */
async function unique(ctx: QueryCtx, userId: Id<'users'>, name: string, except?: Id<'labels'>) {
	const taken = (await labelsOf(ctx, userId)).some(
		(l) => l._id !== except && l.name.toLowerCase() === name.toLowerCase()
	);
	if (taken) throw new ConvexError({ code: 'DUPLICATE' });
}

/** The caller's labels, by name. */
export const list = query({
	args: {},
	returns: v.array(label),
	handler: async (ctx) => {
		await requireIdentity(ctx);
		// Signed in, but `users.ensureUser` hasn't created their row yet: nothing to show.
		const user = await getUser(ctx);
		if (user === null) return [];
		const labels = await labelsOf(ctx, user._id);
		return labels
			.sort((a, b) => a.name.localeCompare(b.name))
			.map(({ _id, name, color }) => ({ _id, name, color }));
	}
});

/**
 * A new label, taking the next colour unless one is given. Throws `INVALID_NAME`, `DUPLICATE`
 * or `TOO_MANY` (more than `maxLabels`).
 */
export const create = mutation({
	args: { name: v.string(), color: v.optional(labelColor) },
	returns: v.id('labels'),
	handler: async (ctx, args) => {
		const user = await requireUser(ctx);
		const name = cleanName(args.name, maxLabelName);
		const existing = await labelsOf(ctx, user._id);
		if (existing.length >= maxLabels) throw new ConvexError({ code: 'TOO_MANY' });
		await unique(ctx, user._id, name);
		return await ctx.db.insert('labels', {
			userId: user._id,
			name,
			color: args.color ?? labelColors[existing.length % labelColors.length],
			createdAt: Date.now()
		});
	}
});

/** Renames or recolours one of the caller's labels. Throws `NOT_FOUND`, `INVALID_NAME`, `DUPLICATE`. */
export const update = mutation({
	args: { labelId: v.id('labels'), name: v.optional(v.string()), color: v.optional(labelColor) },
	returns: v.null(),
	handler: async (ctx, { labelId, ...change }) => {
		const user = await requireUser(ctx);
		const found = await ownLabel(ctx, user._id, labelId);
		if (found === null) throw new ConvexError({ code: 'NOT_FOUND' });
		const patch: Partial<Doc<'labels'>> = {};
		if (change.name !== undefined) {
			patch.name = cleanName(change.name, maxLabelName);
			await unique(ctx, user._id, patch.name, labelId);
		}
		if (change.color !== undefined) patch.color = change.color;
		await ctx.db.patch(labelId, patch);
		return null;
	}
});

/** Deletes up to a batch of a label's delivery labels; true when none are left. */
async function clearBatch(ctx: MutationCtx, labelId: Id<'labels'>) {
	const batch = await ctx.db
		.query('deliveryLabels')
		.withIndex('by_label', (q) => q.eq('labelId', labelId))
		.take(removeBatch);
	for (const row of batch) await ctx.db.delete(row._id);
	return batch.length < removeBatch;
}

/**
 * Deletes one of the caller's labels: it comes off every promotion (the promotions stay where
 * they are) and out of any saved view that filtered by it. Throws `NOT_FOUND`.
 */
export const remove = mutation({
	args: { labelId: v.id('labels') },
	returns: v.null(),
	handler: async (ctx, { labelId }) => {
		const user = await requireUser(ctx);
		const found = await ownLabel(ctx, user._id, labelId);
		if (found === null) throw new ConvexError({ code: 'NOT_FOUND' });
		await ctx.db.delete(labelId);
		const views = await ctx.db
			.query('savedViews')
			.withIndex('by_user', (q) => q.eq('userId', user._id))
			.collect();
		for (const view of views) {
			if (view.labelId === labelId) await ctx.db.patch(view._id, { labelId: undefined });
		}
		if (!(await clearBatch(ctx, labelId))) {
			await ctx.scheduler.runAfter(0, internal.labels.clearRemoved, { labelId });
		}
		return null;
	}
});

/** Carries on clearing a deleted label's delivery labels, a batch per run. */
export const clearRemoved = internalMutation({
	args: { labelId: v.id('labels') },
	returns: v.null(),
	handler: async (ctx, { labelId }) => {
		if (!(await clearBatch(ctx, labelId))) {
			await ctx.scheduler.runAfter(0, internal.labels.clearRemoved, { labelId });
		}
		return null;
	}
});

/**
 * Puts a label on some of the caller's promotions, or takes it off (`on: false`). Throws
 * `NOT_FOUND`, changing nothing, if the label or any promotion isn't the caller's; `TOO_MANY`
 * past `maxApply` promotions or `maxLabelsPerDelivery` labels on one.
 */
export const apply = mutation({
	args: { deliveryIds: v.array(v.id('inboxDeliveries')), labelId: v.id('labels'), on: v.boolean() },
	returns: v.null(),
	handler: async (ctx, { deliveryIds, labelId, on }) => {
		const user = await requireUser(ctx);
		if (deliveryIds.length > maxApply) throw new ConvexError({ code: 'TOO_MANY' });
		if ((await ownLabel(ctx, user._id, labelId)) === null) {
			throw new ConvexError({ code: 'NOT_FOUND' });
		}
		const deliveries = await Promise.all(deliveryIds.map((id) => ctx.db.get(id)));
		if (deliveries.some((d) => d === null || d.subscriberId !== user._id || d.hidden)) {
			throw new ConvexError({ code: 'NOT_FOUND' });
		}
		for (const delivery of deliveries as Doc<'inboxDeliveries'>[]) {
			const current = await ctx.db
				.query('deliveryLabels')
				.withIndex('by_delivery', (q) => q.eq('deliveryId', delivery._id))
				.collect();
			const existing = current.find((row) => row.labelId === labelId);
			if (!on) {
				if (existing) await ctx.db.delete(existing._id);
				continue;
			}
			if (existing) continue;
			if (current.length >= maxLabelsPerDelivery) throw new ConvexError({ code: 'TOO_MANY' });
			await ctx.db.insert('deliveryLabels', {
				subscriberId: user._id,
				deliveryId: delivery._id,
				labelId,
				receivedAt: delivery.receivedAt
			});
		}
		return null;
	}
});
