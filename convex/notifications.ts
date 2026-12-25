import { ConvexError, v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { internal } from './_generated/api';
import {
	internalMutation,
	internalQuery,
	mutation,
	query,
	type MutationCtx,
	type QueryCtx
} from './_generated/server';
import { getUser, requireIdentity, requireUser } from './lib/auth';
import {
	defaultTimeZone,
	deliveryPath,
	digestDue,
	digestSince,
	isTimeZone,
	maxDigestItems,
	maxPushSubscriptions,
	usesBrowser,
	usesDigest
} from './lib/notifications';
import { inviteToken } from './lib/team';
import { withoutTakenDown } from './promotions';
import { digestFrequency, notifyMode } from './schema';
import { activeSubscription } from './subscriptions';

// Opt-in notifications (issue 71, design 23 option 2): email (a digest, or one for each promotion
// as it arrives) and browser notifications, both off until the subscriber turns them on, and per followed publisher which
// of them it uses. Notices only. Turning them off never unfollows; unfollowing stops them.

const settingsOf = (ctx: QueryCtx | MutationCtx, userId: Id<'users'>) =>
	ctx.db
		.query('notificationSettings')
		.withIndex('by_user', (q) => q.eq('userId', userId))
		.unique();

/** The caller's settings row, made with everything off the first time it's needed. */
async function ensureSettings(ctx: MutationCtx, userId: Id<'users'>, timeZone?: string) {
	const existing = await settingsOf(ctx, userId);
	if (existing) {
		if (timeZone && existing.timeZone !== timeZone) await ctx.db.patch(existing._id, { timeZone });
		return (await ctx.db.get(existing._id))!;
	}
	const id = await ctx.db.insert('notificationSettings', {
		userId,
		digest: false,
		frequency: 'daily',
		timeZone: timeZone ?? defaultTimeZone,
		browser: false,
		unsubscribeToken: inviteToken()
	});
	return (await ctx.db.get(id))!;
}

function checkTimeZone(timeZone: string | undefined) {
	if (timeZone !== undefined && !isTimeZone(timeZone)) {
		throw new ConvexError({ code: 'INVALID_TIME_ZONE' });
	}
}

/** The caller's two channels, everything off when they've never changed them. */
export const settings = query({
	args: {},
	returns: v.object({
		digest: v.boolean(),
		frequency: digestFrequency,
		browser: v.boolean(),
		email: v.optional(v.string())
	}),
	handler: async (ctx) => {
		await requireIdentity(ctx);
		const user = await getUser(ctx);
		const row = user ? await settingsOf(ctx, user._id) : null;
		return {
			digest: row?.digest ?? false,
			frequency: row?.frequency ?? 'daily',
			browser: row?.browser ?? false,
			email: user?.email
		};
	}
});

/** Turns a channel on or off, or changes how often email comes. */
export const updateSettings = mutation({
	args: {
		digest: v.optional(v.boolean()),
		frequency: v.optional(digestFrequency),
		browser: v.optional(v.boolean()),
		timeZone: v.optional(v.string())
	},
	returns: v.null(),
	handler: async (ctx, { digest, frequency, browser, timeZone }) => {
		const user = await requireUser(ctx);
		checkTimeZone(timeZone);
		const row = await ensureSettings(ctx, user._id, timeZone);
		await ctx.db.patch(row._id, {
			...(digest === undefined ? {} : { digest }),
			...(frequency === undefined ? {} : { frequency }),
			...(row.frequency === 'instant' && frequency !== undefined && frequency !== 'instant'
				? { instantUntil: Date.now() }
				: {}),
			...(browser === undefined ? {} : { browser })
		});
		return null;
	}
});

/**
 * What one followed publisher may notify the caller by. Choosing a channel that's off turns it
 * on, as the bell's menu says. Throws `NOT_FOLLOWING` for a publisher they don't follow: the
 * setting lives on the follow, so there is nothing to set.
 */
export const setPublisherMode = mutation({
	args: {
		publisherId: v.id('publishers'),
		mode: v.union(notifyMode, v.literal('off')),
		timeZone: v.optional(v.string())
	},
	returns: v.null(),
	handler: async (ctx, { publisherId, mode, timeZone }) => {
		const user = await requireUser(ctx);
		checkTimeZone(timeZone);
		const subscription = await activeSubscription(ctx, user._id, publisherId);
		if (subscription === null) throw new ConvexError({ code: 'NOT_FOLLOWING' });
		const notify = mode === 'off' ? undefined : mode;
		await ctx.db.patch(subscription._id, { notify });
		const row = await ensureSettings(ctx, user._id, timeZone);
		await ctx.db.patch(row._id, {
			...(usesDigest(notify) ? { digest: true } : {}),
			...(usesBrowser(notify) ? { browser: true } : {})
		});
		return null;
	}
});

/** The server's public key, which a browser needs to subscribe. Null when push isn't set up. */
export const pushPublicKey = query({
	args: {},
	returns: v.union(v.string(), v.null()),
	handler: async () => {
		// auth: public — a public key, the same for everyone, and nothing else.
		return process.env.VAPID_PUBLIC_KEY ?? null;
	}
});

/** Saves this browser's push subscription for the caller, or moves it to them. */
export const savePushSubscription = mutation({
	args: { endpoint: v.string(), p256dh: v.string(), auth: v.string() },
	returns: v.null(),
	handler: async (ctx, { endpoint, p256dh, auth }) => {
		const user = await requireUser(ctx);
		if (!endpoint.startsWith('https://') || endpoint.length > 2048) {
			throw new ConvexError({ code: 'INVALID_ENDPOINT' });
		}
		if (p256dh.length > 200 || auth.length > 100) throw new ConvexError({ code: 'INVALID_KEYS' });
		const existing = await ctx.db
			.query('pushSubscriptions')
			.withIndex('by_endpoint', (q) => q.eq('endpoint', endpoint))
			.unique();
		if (existing) {
			// One browser, one person: someone else signing in on it takes it over.
			await ctx.db.patch(existing._id, { userId: user._id, p256dh, auth });
			return null;
		}
		const mine = await ctx.db
			.query('pushSubscriptions')
			.withIndex('by_user', (q) => q.eq('userId', user._id))
			.collect();
		// The oldest browser makes way: it is the likeliest to be gone.
		for (const old of mine
			.sort((a, b) => a.createdAt - b.createdAt)
			.slice(0, Math.max(0, mine.length - maxPushSubscriptions + 1))) {
			await ctx.db.delete(old._id);
		}
		await ctx.db.insert('pushSubscriptions', {
			userId: user._id,
			endpoint,
			p256dh,
			auth,
			createdAt: Date.now()
		});
		return null;
	}
});

/** Forgets this browser, when it stops allowing notifications. */
export const removePushSubscription = mutation({
	args: { endpoint: v.string() },
	returns: v.null(),
	handler: async (ctx, { endpoint }) => {
		const user = await requireUser(ctx);
		const existing = await ctx.db
			.query('pushSubscriptions')
			.withIndex('by_endpoint', (q) => q.eq('endpoint', endpoint))
			.unique();
		if (existing?.userId === user._id) await ctx.db.delete(existing._id);
		return null;
	}
});

/**
 * After a delivery: a browser notification and an email, whichever this publisher uses and the
 * subscriber turned on, the email only if they want one each time. Called from
 * `deliveries.deliver`.
 */
export async function afterDelivery(
	ctx: MutationCtx,
	subscription: Doc<'subscriptions'>,
	deliveryId: Id<'inboxDeliveries'>
) {
	// Muted (issue 72): quiet, so neither. A digest still lists it.
	if (subscription.notify === undefined || subscription.muted) return;
	const row = await settingsOf(ctx, subscription.subscriberId);
	if (row === null) return;
	if (wantsPush(subscription, row)) {
		await ctx.scheduler.runAfter(0, internal.notificationSender.push, { deliveryId });
	}
	if (wantsNewEmail(subscription, row)) {
		await ctx.scheduler.runAfter(0, internal.notificationSender.sendNewEmail, { deliveryId });
	}
}

const wantsPush = (follow: Doc<'subscriptions'>, row: Doc<'notificationSettings'>) =>
	usesBrowser(follow.notify) && row.browser;
const wantsNewEmail = (follow: Doc<'subscriptions'>, row: Doc<'notificationSettings'>) =>
	usesDigest(follow.notify) && row.digest && row.frequency === 'instant';

/**
 * The delivery a queued notice is about, unless it shouldn't go out any more: they may have
 * unfollowed, muted or turned it off since, or the promotion was taken down.
 */
async function stillWanted(
	ctx: QueryCtx,
	deliveryId: Id<'inboxDeliveries'>,
	wants: typeof wantsPush
) {
	const delivery = await ctx.db.get(deliveryId);
	if (delivery === null || delivery.hidden) return null;
	const follow = await activeSubscription(ctx, delivery.subscriberId, delivery.publisherId);
	if (follow === null || follow.muted) return null;
	const row = await settingsOf(ctx, delivery.subscriberId);
	if (row === null || !wants(follow, row)) return null;
	if ((await withoutTakenDown(ctx, [delivery])).length === 0) return null;
	return { delivery, row };
}

/** What a browser notification for a delivery says, and where it goes. */
export const pushFor = internalQuery({
	args: { deliveryId: v.id('inboxDeliveries') },
	returns: v.union(
		v.null(),
		v.object({
			title: v.string(),
			body: v.string(),
			path: v.string(),
			tag: v.string(),
			targets: v.array(v.object({ endpoint: v.string(), p256dh: v.string(), auth: v.string() }))
		})
	),
	handler: async (ctx, { deliveryId }) => {
		const wanted = await stillWanted(ctx, deliveryId, wantsPush);
		if (wanted === null) return null;
		const { delivery } = wanted;
		const targets = await ctx.db
			.query('pushSubscriptions')
			.withIndex('by_user', (q) => q.eq('userId', delivery.subscriberId))
			.collect();
		if (targets.length === 0) return null;
		return {
			title: delivery.publisherName,
			body: delivery.title,
			path: deliveryPath(deliveryId),
			tag: deliveryId,
			targets: targets.map(({ endpoint, p256dh, auth }) => ({ endpoint, p256dh, auth }))
		};
	}
});

/** What the email about one delivery says, and who it goes to. */
export const newEmailFor = internalQuery({
	args: { deliveryId: v.id('inboxDeliveries') },
	returns: v.union(
		v.null(),
		v.object({
			to: v.string(),
			publisherName: v.string(),
			title: v.string(),
			path: v.string(),
			unsubscribeToken: v.string()
		})
	),
	handler: async (ctx, { deliveryId }) => {
		const wanted = await stillWanted(ctx, deliveryId, wantsNewEmail);
		if (wanted === null) return null;
		const { delivery, row } = wanted;
		const user = await ctx.db.get(delivery.subscriberId);
		if (!user?.email || user.deletedAt !== undefined) return null;
		return {
			to: user.email,
			publisherName: delivery.publisherName,
			title: delivery.title,
			path: deliveryPath(deliveryId),
			unsubscribeToken: row.unsubscribeToken
		};
	}
});

/** A push service said this browser is gone. */
export const dropPushSubscription = internalMutation({
	args: { endpoint: v.string() },
	returns: v.null(),
	handler: async (ctx, { endpoint }) => {
		const existing = await ctx.db
			.query('pushSubscriptions')
			.withIndex('by_endpoint', (q) => q.eq('endpoint', endpoint))
			.unique();
		if (existing) await ctx.db.delete(existing._id);
		return null;
	}
});

/** Hourly: queues a digest for everyone whose 8am it is. */
export const queueDigests = internalMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const now = Date.now();
		const on = await ctx.db
			.query('notificationSettings')
			.withIndex('by_digest', (q) => q.eq('digest', true))
			.collect();
		for (const row of on) {
			const { frequency } = row;
			if (frequency === 'instant' || !digestDue(row, now)) continue;
			// Claimed here, in the same transaction, so a second run can't send it again.
			await ctx.db.patch(row._id, { digestSentAt: now });
			await ctx.scheduler.runAfter(0, internal.notificationSender.sendDigest, {
				userId: row.userId,
				since: digestSince({ ...row, frequency }, now),
				until: now
			});
		}
		return null;
	}
});

/** What one digest lists: deliveries in the window from publishers that use the digest. */
export const digestFor = internalQuery({
	args: { userId: v.id('users'), since: v.number(), until: v.number() },
	returns: v.union(
		v.null(),
		v.object({
			to: v.string(),
			frequency: v.union(v.literal('daily'), v.literal('weekly')),
			timeZone: v.string(),
			unsubscribeToken: v.string(),
			total: v.number(),
			items: v.array(
				v.object({
					publisherName: v.string(),
					title: v.string(),
					receivedAt: v.number(),
					path: v.string()
				})
			)
		})
	),
	handler: async (ctx, { userId, since, until }) => {
		const user = await ctx.db.get(userId);
		const row = await settingsOf(ctx, userId);
		if (!user?.email || user.deletedAt !== undefined || !row?.digest) return null;
		// They changed to an email each time since it was queued.
		if (row.frequency === 'instant') return null;
		const follows = await ctx.db
			.query('subscriptions')
			.withIndex('by_subscriber_revoked', (q) =>
				q.eq('subscriberId', userId).eq('revokedAt', undefined)
			)
			.collect();
		const inDigest = new Set(follows.filter((s) => usesDigest(s.notify)).map((s) => s.publisherId));
		if (inDigest.size === 0) return null;
		const arrived = await ctx.db
			.query('inboxDeliveries')
			.withIndex('by_subscriber_received', (q) =>
				q.eq('subscriberId', userId).gt('receivedAt', since).lte('receivedAt', until)
			)
			.order('desc')
			.collect();
		const listed = await withoutTakenDown(
			ctx,
			arrived.filter((d) => inDigest.has(d.publisherId) && !d.hidden && !d.test)
		);
		if (listed.length === 0) return null;
		return {
			to: user.email,
			frequency: row.frequency,
			timeZone: row.timeZone,
			unsubscribeToken: row.unsubscribeToken,
			total: listed.length,
			items: listed.slice(0, maxDigestItems).map((d) => ({
				publisherName: d.publisherName,
				title: d.title,
				receivedAt: d.receivedAt,
				path: deliveryPath(d._id)
			}))
		};
	}
});

/** The emails' one-click unsubscribe: turns them off, digest or not, signed out. Follows stay. */
export const unsubscribeDigest = internalMutation({
	args: { token: v.string() },
	returns: v.boolean(),
	handler: async (ctx, { token }) => {
		const row = await ctx.db
			.query('notificationSettings')
			.withIndex('by_unsubscribe_token', (q) => q.eq('unsubscribeToken', token))
			.unique();
		if (row === null) return false;
		await ctx.db.patch(row._id, { digest: false });
		return true;
	}
});
