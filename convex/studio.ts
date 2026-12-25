import { membershipRole, publisherStatus } from './schema';
import { v } from 'convex/values';
import { query } from './_generated/server';
import { isEnabled } from './featureFlags';
import { followerCount } from './campaigns';
import { openTest } from './lib/subjectTests';
import { publisherCount } from './lib/topics';
import { contentLinkResult, linkExpiry } from './lib/contentLinks';
import { signedInteractiveLink } from './lib/interactiveLinks';
import { followersByMonth } from './lib/followers';
import { monthKey, monthStart, recentMonths } from './lib/months';
import { sentAt, updatable } from './lib/updates';
import { getUser, requirePublisherMember, requireIdentity } from './lib/auth';
import { promotionVisibility } from './schema';

// The studio lists (issue 140): the dashboard, Promotions and Templates. Each acts for one
// publisher and checks the caller's membership of it. Numbers are aggregates only; no list
// names a subscriber (PLAN.md, "Privacy").

/**
 * Where a promotion is in its life: its latest campaign's status while that is waiting for
 * review, rejected, scheduled, going out, paused or failed; otherwise `published` once anyone has received it, or `draft`.
 * `removed` is an admin's takedown, and comes before all of these.
 */
export const publicationStatus = v.union(
	v.literal('draft'),
	v.literal('review'),
	v.literal('rejected'),
	v.literal('scheduled'),
	v.literal('publishing'),
	v.literal('paused'),
	v.literal('published'),
	v.literal('failed'),
	v.literal('removed')
);

/**
 * The publishers the caller is a member of, by name, with the slug and status their follow link
 * needs (issue 68). Empty for anyone else.
 */
export const publishers = query({
	args: {},
	returns: v.array(
		v.object({
			_id: v.id('publishers'),
			name: v.string(),
			slug: v.string(),
			status: publisherStatus,
			/** The caller's role there (issue 69). */
			role: membershipRole,
			/** Plans are switched on (issue 78), so the studio shows the Plan page. */
			plans: v.boolean()
		})
	),
	handler: async (ctx) => {
		await requireIdentity(ctx);
		// Signed in, but `users.ensureUser` hasn't created their row yet: nothing to show.
		const user = await getUser(ctx);
		if (user === null) return [];
		const memberships = await ctx.db
			.query('publisherMemberships')
			.withIndex('by_user', (q) => q.eq('userId', user._id))
			.collect();
		const plans = await isEnabled(ctx, 'plans');
		const rows = await Promise.all(
			memberships.map(async (m) => {
				const publisher = await ctx.db.get(m.publisherId);
				return (
					publisher && {
						_id: publisher._id,
						name: publisher.name,
						slug: publisher.slug,
						status: publisher.status,
						role: m.role,
						plans
					}
				);
			})
		);
		return rows.filter((r) => r !== null).sort((a, b) => a.name.localeCompare(b.name));
	}
});

const promotionRow = v.object({
	_id: v.id('promotions'),
	title: v.string(),
	status: publicationStatus,
	/** Why it was taken down, or its send rejected: the admin's reason, never their note. */
	removedReason: v.optional(v.string()),
	/** The promotion's own draft, opened by Edit. */
	draftId: v.optional(v.id('templates')),
	/** The draft's working copy, for the dashboard's thumbnails. */
	preview: v.optional(v.object({ html: v.string(), css: v.string() })),
	/** When the draft was last saved, or the promotion last published or updated. */
	updatedAt: v.number(),
	/** It was updated since it was sent (design 37), so `updatedAt` is when. */
	updated: v.boolean(),
	/** Published, with changes followers don't have, and where they stand. */
	changes: v.optional(v.union(v.literal('unsent'), v.literal('review'), v.literal('rejected'))),
	delivered: v.number(),
	/** Going out, and still trying two subjects (issue 79). */
	testing: v.boolean(),
	/** Who can read it: followers only, or anyone on the brand page too. */
	visibility: promotionVisibility
});

/**
 * The publisher's promotions, most recently changed first. One taken down stays listed, with
 * the reason, which is how the publisher learns of it.
 */
export const promotions = query({
	args: { publisherId: v.id('publishers') },
	returns: v.array(promotionRow),
	handler: async (ctx, { publisherId }) => {
		await requirePublisherMember(ctx, publisherId);
		const promotions = await ctx.db
			.query('promotions')
			.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
			.collect();
		const campaigns = await ctx.db
			.query('campaigns')
			.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
			.collect();

		const rows = await Promise.all(
			promotions.map(async (promotion) => {
				const draft = await ctx.db
					.query('templates')
					.withIndex('by_promotion', (q) => q.eq('promotionId', promotion._id))
					.first();
				const revision = promotion.currentRevisionId
					? await ctx.db.get(promotion.currentRevisionId)
					: null;
				const published = revision !== null;
				const own = campaigns.filter((c) => c.promotionId === promotion._id);
				// Campaigns come oldest first, so the last is the latest.
				// A cancelled schedule that delivered nothing leaves the promotion as it was.
				const send = own.findLast((c) => c.status !== 'canceled' || c.delivered > 0);
				const latest = send?.status;
				const sent = updatable(own.toReversed());
				const removed = promotion.status === 'removed';
				const status = removed
					? ('removed' as const)
					: latest === 'review' ||
						  latest === 'rejected' ||
						  latest === 'scheduled' ||
						  latest === 'publishing' ||
						  latest === 'paused' ||
						  latest === 'failed'
						? latest
						: published
							? ('published' as const)
							: ('draft' as const);
				return {
					_id: promotion._id,
					title: promotion.title,
					status,
					removedReason: removed
						? promotion.statusReason
						: latest === 'rejected'
							? own.findLast((c) => c.status === 'rejected')?.rejectedReason
							: undefined,
					draftId: draft?._id,
					preview: !published && draft ? { html: draft.html, css: draft.css } : undefined,
					updatedAt: revision?.publishedAt ?? draft?.updatedAt ?? promotion._creationTime,
					updated: sent?.update !== undefined && sent.update.revisionId === revision?._id,
					changes:
						status !== 'published' || !sent || !draft
							? undefined
							: sent.pendingUpdate
								? ('review' as const)
								: sent.draftVersion === draft.version
									? undefined
									: sent.updateRejected
										? ('rejected' as const)
										: ('unsent' as const),
					delivered: own.reduce((sum, c) => sum + publisherCount(c, c.delivered), 0),
					testing: status === 'publishing' && !!send && openTest(send) !== undefined,
					visibility: promotion.visibility ?? 'subscribers'
				};
			})
		);
		return rows.sort((a, b) => b.updatedAt - a.updatedAt);
	}
});

const monthCount = v.object({ month: v.string(), count: v.number() });

/** How many months the dashboard's charts show, this one included. */
const chartMonths = 6;

/**
 * The top of the dashboard: followers at the end of each month, and promotions published in each,
 * both up to now. A promotion counts once, in the month it last went out.
 */
export const summary = query({
	args: { publisherId: v.id('publishers') },
	returns: v.object({
		name: v.string(),
		followers: v.number(),
		publishedThisMonth: v.number(),
		/** Starts later than `publishedByMonth` when earlier totals aren't known. */
		followersByMonth: v.array(monthCount),
		publishedByMonth: v.array(monthCount)
	}),
	handler: async (ctx, { publisherId }) => {
		await requirePublisherMember(ctx, publisherId);
		const publisher = (await ctx.db.get(publisherId))!;
		const months = recentMonths(chartMonths);
		const from = monthStart(months[0]);
		const promotions = await ctx.db
			.query('promotions')
			.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
			.collect();
		const published = new Map(months.map((month) => [month, 0]));
		for (const promotion of promotions) {
			const revision = promotion.currentRevisionId
				? await ctx.db.get(promotion.currentRevisionId)
				: null;
			if (!revision || revision.publishedAt < from) continue;
			// Not `publishedAt` alone, which an update to an older one moves (design 37).
			const month = monthKey(await sentAt(ctx, revision));
			const count = published.get(month);
			if (count !== undefined) published.set(month, count + 1);
		}
		return {
			name: publisher.name,
			followers: await followerCount(ctx, publisherId),
			publishedThisMonth: published.get(months.at(-1)!)!,
			followersByMonth: await followersByMonth(ctx, publisherId, chartMonths),
			publishedByMonth: months.map((month) => ({ month, count: published.get(month)! }))
		};
	}
});

/** A published promotion's current revision, for Preview. */
export const published = query({
	args: { promotionId: v.id('promotions') },
	returns: v.union(v.null(), v.object({ title: v.string(), html: v.string(), css: v.string() })),
	handler: async (ctx, { promotionId }) => {
		const promotion = await ctx.db.get(promotionId);
		if (promotion === null) return null;
		await requirePublisherMember(ctx, promotion.publisherId);
		const revision = promotion.currentRevisionId
			? await ctx.db.get(promotion.currentRevisionId)
			: null;
		const artifact = revision && (await ctx.db.get(revision.artifactId));
		if (!revision || !artifact) return null;
		return { title: revision.title, html: artifact.html, css: artifact.css };
	}
});

/**
 * A signed link to a published promotion's current interactive version on the frames server
 * (ADR-004, issue 76), for Preview, by the same rules as readers get one. Null when there's none
 * to show (`signedInteractiveLink` says when); Preview then shows the static version.
 */
export const interactiveLink = query({
	args: { promotionId: v.id('promotions'), window: v.number() },
	returns: contentLinkResult,
	handler: async (ctx, { promotionId, window }) => {
		const promotion = await ctx.db.get(promotionId);
		if (promotion === null) return null;
		await requirePublisherMember(ctx, promotion.publisherId);
		const expires = linkExpiry(window, Date.now());
		if (expires === null || promotion.status === 'removed') return null;
		const revision = promotion.currentRevisionId
			? await ctx.db.get(promotion.currentRevisionId)
			: null;
		if (revision === null) return null;
		return signedInteractiveLink(ctx, { promotionId, revision, expires });
	}
});
