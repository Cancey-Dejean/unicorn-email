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
import { requireUser } from './lib/auth';
import { followersChanged } from './lib/followers';
import { topicChoiceChanged } from './lib/topicCounts';
import { forgetInbox } from './lib/inboxCounts';
import { rateLimits, type RateLimitedAction } from './lib/rateLimits';
import { applicationsBy } from './publishers';

// Account (issue 57): downloading your data and deleting your account. Deleting removes what is
// about the person and keeps the `users` row, with nothing in it, because records other people
// rely on point at it: revoked consent, reports without their note, audit events, and promotions
// and revisions they published.

/** Deliveries erased in one transaction. */
const eraseBatch = 200;

/** The publishers the user is the only owner of, whose promotions and followers depend on them. */
async function soleOwnerOf(ctx: QueryCtx, userId: Id<'users'>) {
	const memberships = await ctx.db
		.query('publisherMemberships')
		.withIndex('by_user', (q) => q.eq('userId', userId))
		.collect();
	const names: string[] = [];
	for (const membership of memberships) {
		if (membership.role !== 'owner') continue;
		const members = await ctx.db
			.query('publisherMemberships')
			.withIndex('by_publisher_user', (q) => q.eq('publisherId', membership.publisherId))
			.collect();
		if (members.some((m) => m.role === 'owner' && m.userId !== userId)) continue;
		const publisher = await ctx.db.get(membership.publisherId);
		if (publisher) names.push(publisher.name);
	}
	return names.sort((a, b) => a.localeCompare(b));
}

/** The publishers standing in the way of deleting the caller's account. */
export const deleteBlockers = query({
	args: {},
	returns: v.array(v.string()),
	handler: async (ctx) => {
		const user = await requireUser(ctx);
		return await soleOwnerOf(ctx, user._id);
	}
});

/**
 * Everything held about the caller, for them to download: their profile, who they follow and the
 * consent behind it, what they received and did with it, their reports, memberships and
 * applications.
 * Promotions' content isn't theirs, so a delivery names it rather than copying it.
 */
export const exportData = query({
	args: {},
	returns: v.object({
		exportedAt: v.number(),
		profile: v.object({ name: v.optional(v.string()), email: v.optional(v.string()) }),
		follows: v.array(
			v.object({
				publisher: v.string(),
				consentedAt: v.number(),
				source: v.string(),
				revokedAt: v.optional(v.number()),
				notify: v.optional(v.string()),
				/** Issue 72: muted, so new promotions went straight to Archive. */
				muted: v.boolean(),
				/** Issue 79: the only topics they asked for, and when; absent for everything. */
				topics: v.optional(v.array(v.string())),
				topicsAt: v.optional(v.number())
			})
		),
		/** Issue 72: their labels and saved views. */
		labels: v.array(v.object({ name: v.string(), color: v.string() })),
		views: v.array(
			v.object({
				name: v.string(),
				folder: v.string(),
				search: v.string(),
				publisher: v.optional(v.string()),
				label: v.optional(v.string()),
				unreadOnly: v.boolean()
			})
		),
		/** Issue 71: the two channels, and how many browsers may show notifications. */
		notifications: v.object({
			digest: v.boolean(),
			frequency: v.string(),
			timeZone: v.optional(v.string()),
			browser: v.boolean(),
			browsers: v.number()
		}),
		inbox: v.array(
			v.object({
				publisher: v.string(),
				title: v.string(),
				receivedAt: v.number(),
				read: v.boolean(),
				favorite: v.boolean(),
				archived: v.boolean(),
				hidden: v.boolean(),
				labels: v.array(v.string())
			})
		),
		reports: v.array(
			v.object({
				title: v.string(),
				reason: v.string(),
				note: v.optional(v.string()),
				reportedAt: v.number()
			})
		),
		publishers: v.array(v.object({ publisher: v.string(), role: v.string() })),
		applications: v.array(
			v.object({
				publisher: v.string(),
				category: v.string(),
				description: v.string(),
				website: v.optional(v.string()),
				appliedAt: v.number(),
				status: v.string()
			})
		)
	}),
	handler: async (ctx) => {
		const user = await requireUser(ctx);
		const [subscriptions, deliveries, reports, memberships, settings, browsers] = await Promise.all(
			[
				ctx.db
					.query('subscriptions')
					.withIndex('by_subscriber_publisher', (q) => q.eq('subscriberId', user._id))
					.collect(),
				ctx.db
					.query('inboxDeliveries')
					.withIndex('by_subscriber_received', (q) => q.eq('subscriberId', user._id))
					.order('desc')
					.collect(),
				ctx.db
					.query('promotionReports')
					.withIndex('by_reporter', (q) => q.eq('reporterId', user._id))
					.collect(),
				ctx.db
					.query('publisherMemberships')
					.withIndex('by_user', (q) => q.eq('userId', user._id))
					.collect(),
				ctx.db
					.query('notificationSettings')
					.withIndex('by_user', (q) => q.eq('userId', user._id))
					.unique(),
				ctx.db
					.query('pushSubscriptions')
					.withIndex('by_user', (q) => q.eq('userId', user._id))
					.collect()
			]
		);
		const nameOf = async (publisherId: Id<'publishers'>) =>
			(await ctx.db.get(publisherId))?.name ?? 'A publisher';
		const [labels, views, labelled] = await Promise.all([
			ctx.db
				.query('labels')
				.withIndex('by_user', (q) => q.eq('userId', user._id))
				.collect(),
			ctx.db
				.query('savedViews')
				.withIndex('by_user', (q) => q.eq('userId', user._id))
				.collect(),
			ctx.db
				.query('deliveryLabels')
				.withIndex('by_subscriber', (q) => q.eq('subscriberId', user._id))
				.collect()
		]);
		const labelName = new Map(labels.map((l) => [l._id, l.name]));
		const labelsOn = new Map<Id<'inboxDeliveries'>, string[]>();
		for (const row of labelled) {
			const name = labelName.get(row.labelId);
			if (name) labelsOn.set(row.deliveryId, [...(labelsOn.get(row.deliveryId) ?? []), name]);
		}
		return {
			exportedAt: Date.now(),
			profile: { name: user.name, email: user.email },
			follows: await Promise.all(
				subscriptions.map(async (s) => ({
					publisher: await nameOf(s.publisherId),
					consentedAt: s.consentedAt,
					source: s.source,
					revokedAt: s.revokedAt,
					notify: s.notify,
					muted: s.muted === true,
					topics:
						s.topics &&
						(await Promise.all(
							s.topics.map(async (id) => (await ctx.db.get(id))?.name ?? 'A topic')
						)),
					topicsAt: s.topicsAt
				}))
			),
			labels: labels.map((l) => ({ name: l.name, color: l.color })),
			views: await Promise.all(
				views.map(async (view) => ({
					name: view.name,
					folder: view.folder,
					search: view.q,
					publisher: view.publisherId && (await nameOf(view.publisherId)),
					label: view.labelId && labelName.get(view.labelId),
					unreadOnly: view.unread === true
				}))
			),
			notifications: {
				digest: settings?.digest ?? false,
				frequency: settings?.frequency ?? 'daily',
				timeZone: settings?.timeZone,
				browser: settings?.browser ?? false,
				browsers: browsers.length
			},
			inbox: deliveries.map((d) => ({
				publisher: d.publisherName,
				title: d.title,
				receivedAt: d.receivedAt,
				read: d.read,
				favorite: d.favorite,
				archived: d.archived,
				hidden: d.hidden,
				labels: labelsOn.get(d._id) ?? []
			})),
			reports: await Promise.all(
				reports.map(async (r) => ({
					title: (await ctx.db.get(r.revisionId))?.title ?? 'A promotion',
					reason: r.reason,
					note: r.note,
					reportedAt: r._creationTime
				}))
			),
			publishers: await Promise.all(
				memberships.map(async (m) => ({
					publisher: await nameOf(m.publisherId),
					role: m.role
				}))
			),
			applications: (await applicationsBy(ctx, user._id)).map((p) => ({
				publisher: p.name,
				category: p.category,
				description: p.description,
				website: p.website,
				appliedAt: p._creationTime,
				status: p.status
			}))
		};
	}
});

/** Removes what is about the user, in one transaction apart from their deliveries. */
async function erase(ctx: MutationCtx, user: Doc<'users'>) {
	const now = Date.now();
	const active = await ctx.db
		.query('subscriptions')
		.withIndex('by_subscriber_revoked', (q) =>
			q.eq('subscriberId', user._id).eq('revokedAt', undefined)
		)
		.collect();
	for (const subscription of active) {
		await ctx.db.patch(subscription._id, { revokedAt: now, notify: undefined, muted: undefined });
		await followersChanged(ctx, subscription.publisherId, -1);
		await topicChoiceChanged(ctx, subscription, -1);
	}
	// What they asked for goes from every follow, past ones too (issue 79).
	const follows = await ctx.db
		.query('subscriptions')
		.withIndex('by_subscriber_publisher', (q) => q.eq('subscriberId', user._id))
		.collect();
	for (const { _id, topics, topicsAt } of follows) {
		if (topics || topicsAt) await ctx.db.patch(_id, { topics: undefined, topicsAt: undefined });
	}

	// Inbox organization (issue 72): labels, what they were on, and saved views.
	for (const table of ['labels', 'savedViews'] as const) {
		const rows = await ctx.db
			.query(table)
			.withIndex('by_user', (q) => q.eq('userId', user._id))
			.collect();
		for (const row of rows) await ctx.db.delete(row._id);
	}
	const labelled = await ctx.db
		.query('deliveryLabels')
		.withIndex('by_subscriber', (q) => q.eq('subscriberId', user._id))
		.collect();
	for (const row of labelled) await ctx.db.delete(row._id);
	const erased = await ctx.db
		.query('erasedDeliveries')
		.withIndex('by_subscriber', (q) => q.eq('subscriberId', user._id))
		.collect();
	for (const row of erased) await ctx.db.delete(row._id);

	// Notifications (issue 71): their settings, the unsubscribe token, and every browser.
	const settings = await ctx.db
		.query('notificationSettings')
		.withIndex('by_user', (q) => q.eq('userId', user._id))
		.collect();
	for (const row of settings) await ctx.db.delete(row._id);
	const browsers = await ctx.db
		.query('pushSubscriptions')
		.withIndex('by_user', (q) => q.eq('userId', user._id))
		.collect();
	for (const browser of browsers) await ctx.db.delete(browser._id);

	const reports = await ctx.db
		.query('promotionReports')
		.withIndex('by_reporter', (q) => q.eq('reporterId', user._id))
		.collect();
	for (const report of reports) {
		if (report.note !== undefined) await ctx.db.patch(report._id, { note: undefined });
	}

	const memberships = await ctx.db
		.query('publisherMemberships')
		.withIndex('by_user', (q) => q.eq('userId', user._id))
		.collect();
	for (const membership of memberships) await ctx.db.delete(membership._id);
	const roles = await ctx.db
		.query('platformRoles')
		.withIndex('by_user', (q) => q.eq('userId', user._id))
		.collect();
	for (const role of roles) await ctx.db.delete(role._id);

	// An application still waiting goes with them: nobody is left to approve it for.
	for (const application of await applicationsBy(ctx, user._id)) {
		if (application.status === 'pending') await ctx.db.delete(application._id);
	}

	for (const action of Object.keys(rateLimits) as RateLimitedAction[]) {
		const limit = await ctx.db
			.query('rateLimits')
			.withIndex('by_key', (q) => q.eq('key', `${action}:${user._id}`))
			.unique();
		if (limit) await ctx.db.delete(limit._id);
	}

	// The Clerk IDs go too, so nothing links this row to the person, and signing in again with the
	// same Clerk user would start a new, empty account.
	await ctx.db.patch(user._id, {
		tokenIdentifier: `deleted|${user._id}`,
		clerkId: `deleted|${user._id}`,
		email: undefined,
		name: undefined,
		imageUrl: undefined,
		searchText: undefined,
		deletedAt: now
	});
	await ctx.scheduler.runAfter(0, internal.account.eraseDeliveries, { subscriberId: user._id });
}

/**
 * Deletes the caller's account from the app; the client then deletes the Clerk user. Refused with
 * `ONLY_OWNER`, naming the publishers, while they are the only owner of any.
 */
export const deleteMine = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const user = await requireUser(ctx);
		const publishers = await soleOwnerOf(ctx, user._id);
		if (publishers.length) throw new ConvexError({ code: 'ONLY_OWNER', publishers });
		await erase(ctx, user);
		return null;
	}
});

/**
 * A Clerk user is gone (`user.deleted`). Usually they deleted from Account and there is nothing
 * left to do. Deleted in Clerk's dashboard, they can't be refused, so a publisher they alone own
 * is left for an admin.
 */
export const eraseDeletedClerkUser = internalMutation({
	args: { clerkId: v.string() },
	returns: v.null(),
	handler: async (ctx, { clerkId }) => {
		const user = await ctx.db
			.query('users')
			.withIndex('by_clerk_id', (q) => q.eq('clerkId', clerkId))
			.unique();
		if (user) await erase(ctx, user);
		return null;
	}
});

/** Deletes a deleted account's inbox, a batch at a time. */
export const eraseDeliveries = internalMutation({
	args: { subscriberId: v.id('users') },
	returns: v.null(),
	handler: async (ctx, { subscriberId }) => {
		const deliveries = await ctx.db
			.query('inboxDeliveries')
			.withIndex('by_subscriber_received', (q) => q.eq('subscriberId', subscriberId))
			.take(eraseBatch);
		for (const delivery of deliveries) await ctx.db.delete(delivery._id);
		if (deliveries.length === eraseBatch) {
			await ctx.scheduler.runAfter(0, internal.account.eraseDeliveries, { subscriberId });
		} else {
			await forgetInbox(ctx, subscriberId);
		}
		return null;
	}
});
