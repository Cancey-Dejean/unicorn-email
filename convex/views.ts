import { ConvexError, v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { getUser, requireIdentity, requireUser } from './lib/auth';
import { cleanName, maxViewName, maxViewSearch, maxViews } from './lib/organize';
import { ownLabel } from './labels';
import { activeSubscription } from './subscriptions';
import { inboxFolder } from './schema';

// Saved views (issue 72): a search with filters, named, shown as a tab beside the folders. Only
// ever the caller's own.

const view = v.object({
	_id: v.id('savedViews'),
	name: v.string(),
	folder: inboxFolder,
	q: v.string(),
	publisherId: v.optional(v.id('publishers')),
	labelId: v.optional(v.id('labels')),
	unread: v.optional(v.literal(true))
});

/** The caller's views, oldest first, as their tabs run. */
export const list = query({
	args: {},
	returns: v.array(view),
	handler: async (ctx) => {
		await requireIdentity(ctx);
		// Signed in, but `users.ensureUser` hasn't created their row yet: nothing to show.
		const user = await getUser(ctx);
		if (user === null) return [];
		const views = await ctx.db
			.query('savedViews')
			.withIndex('by_user', (q) => q.eq('userId', user._id))
			.collect();
		return views.map(({ _id, name, folder, q, publisherId, labelId, unread }) => ({
			_id,
			name,
			folder,
			q,
			publisherId,
			labelId,
			unread
		}));
	}
});

/**
 * Saves the search and filters as a view. A label must be the caller's and a publisher one they
 * follow. Throws `INVALID_NAME`, `INVALID_SEARCH`, `NOT_FOUND` or `TOO_MANY` (past `maxViews`).
 */
export const create = mutation({
	args: {
		name: v.string(),
		folder: inboxFolder,
		q: v.string(),
		publisherId: v.optional(v.id('publishers')),
		labelId: v.optional(v.id('labels')),
		unread: v.optional(v.literal(true))
	},
	returns: v.id('savedViews'),
	handler: async (ctx, args) => {
		const user = await requireUser(ctx);
		const name = cleanName(args.name, maxViewName);
		const q = args.q.trim();
		if (q.length > maxViewSearch) throw new ConvexError({ code: 'INVALID_SEARCH' });
		const existing = await ctx.db
			.query('savedViews')
			.withIndex('by_user', (q) => q.eq('userId', user._id))
			.collect();
		if (existing.length >= maxViews) throw new ConvexError({ code: 'TOO_MANY' });
		if (args.labelId !== undefined && (await ownLabel(ctx, user._id, args.labelId)) === null) {
			throw new ConvexError({ code: 'NOT_FOUND' });
		}
		if (
			args.publisherId !== undefined &&
			(await activeSubscription(ctx, user._id, args.publisherId)) === null
		) {
			throw new ConvexError({ code: 'NOT_FOUND' });
		}
		return await ctx.db.insert('savedViews', {
			userId: user._id,
			name,
			folder: args.folder,
			q,
			publisherId: args.publisherId,
			labelId: args.labelId,
			unread: args.unread,
			createdAt: Date.now()
		});
	}
});

/** Deletes one of the caller's views. Throws `NOT_FOUND`. */
export const remove = mutation({
	args: { viewId: v.id('savedViews') },
	returns: v.null(),
	handler: async (ctx, { viewId }) => {
		const user = await requireUser(ctx);
		const found = await ctx.db.get(viewId);
		if (found === null || found.userId !== user._id) throw new ConvexError({ code: 'NOT_FOUND' });
		await ctx.db.delete(viewId);
		return null;
	}
});
