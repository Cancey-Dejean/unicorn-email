import { ConvexError, v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { internalQuery, mutation, type MutationCtx, type QueryCtx } from './_generated/server';
import { requirePublisherMember } from './lib/auth';
import { sanitizePromotion } from './lib/sanitize';
import { sha256 } from './lib/sha256';
import { promotionVisibility } from './schema';

/**
 * The deliveries a subscriber may still see: all but those of a promotion taken down (issue 54).
 * Read here rather than copied onto each delivery, so a takedown reaches every recipient in one
 * transaction, however many there are, and restoring leaves their flags as they were.
 */
export async function withoutTakenDown(ctx: QueryCtx, deliveries: Doc<'inboxDeliveries'>[]) {
	const ids = [...new Set(deliveries.map((d) => d.promotionId))];
	const promotions = await Promise.all(ids.map((id) => ctx.db.get(id)));
	const removed = new Set(promotions.filter((p) => p?.status === 'removed').map((p) => p!._id));
	return deliveries.filter((d) => !removed.has(d.promotionId));
}

/**
 * A promotion's artifact for the content origin (issue 61), which has already checked the signed
 * link naming both. Read fresh on every request, so a takedown applies at once to links already
 * handed out. Null when either doesn't exist or the artifact isn't the promotion's publisher's.
 */
export const servableContent = internalQuery({
	args: { promotionId: v.string(), artifactId: v.string() },
	returns: v.union(
		v.null(),
		v.object({ removed: v.literal(true) }),
		v.object({ html: v.string(), css: v.string() })
	),
	handler: async (ctx, args) => {
		const promotionId = ctx.db.normalizeId('promotions', args.promotionId);
		const artifactId = ctx.db.normalizeId('renderArtifacts', args.artifactId);
		const promotion = promotionId && (await ctx.db.get(promotionId));
		const artifact = artifactId && (await ctx.db.get(artifactId));
		if (!promotion || !artifact || artifact.publisherId !== promotion.publisherId) return null;
		if (promotion.status === 'removed') return { removed: true as const };
		return { html: artifact.html, css: artifact.css };
	}
});

/**
 * Sets who can read a promotion, for members of its publisher. A setting, not content: no
 * revision is made and deliveries are left as they are. Refused while it is taken down.
 */
export const setVisibility = mutation({
	args: { promotionId: v.id('promotions'), visibility: promotionVisibility },
	returns: v.null(),
	handler: async (ctx, { promotionId, visibility }) => {
		const promotion = await ctx.db.get(promotionId);
		if (promotion === null) throw new ConvexError({ code: 'NOT_FOUND' });
		await requirePublisherMember(ctx, promotion.publisherId);
		if (promotion.status === 'removed') throw new ConvexError({ code: 'PROMOTION_REMOVED' });
		if ((promotion.visibility ?? 'subscribers') !== visibility) {
			await ctx.db.patch(promotionId, { visibility });
		}
		return null;
	}
});

/**
 * Sanitizes promotion content and stores the result as a publisher's render artifact. This is
 * the only place artifacts are written, so only sanitized output is ever stored (issue 44): the
 * caller passes the designer's source, never content it vouches for. A publisher's identical
 * content is stored once: the existing artifact is returned.
 */
export async function storeArtifact(
	ctx: MutationCtx,
	{ publisherId, ...source }: { publisherId: Id<'publishers'>; html: string; css: string }
): Promise<Id<'renderArtifacts'>> {
	const sanitized = sanitizePromotion(source);
	if (!sanitized.ok) {
		throw new ConvexError({ code: 'TOO_LARGE', message: sanitized.reason });
	}
	const { html, css } = sanitized;
	const contentHash = await sha256(JSON.stringify([html, css]));
	const existing = await ctx.db
		.query('renderArtifacts')
		.withIndex('by_publisher_hash', (q) =>
			q.eq('publisherId', publisherId).eq('contentHash', contentHash)
		)
		.first();
	if (existing) return existing._id;
	const encoder = new TextEncoder();
	return await ctx.db.insert('renderArtifacts', {
		publisherId,
		html,
		css,
		contentHash,
		byteSize: encoder.encode(html).byteLength + encoder.encode(css).byteLength
	});
}

/**
 * Publishes a new immutable revision of a promotion, numbered one past the latest, and, unless
 * `current` is false, makes it the promotion's current revision. Earlier revisions are never
 * changed. The artifact must belong to the promotion's publisher.
 */
export async function publishRevision(
	ctx: MutationCtx,
	{
		promotionId,
		artifactId,
		title,
		preheader,
		publishedBy,
		current = true
	}: {
		promotionId: Id<'promotions'>;
		artifactId: Id<'renderArtifacts'>;
		title: string;
		preheader: string;
		publishedBy: Id<'users'>;
		/** False for a scheduled send, which becomes current when it starts going out. */
		current?: boolean;
	}
): Promise<Id<'publicationRevisions'>> {
	const promotion = await ctx.db.get(promotionId);
	if (promotion === null) throw new ConvexError({ code: 'NOT_FOUND' });
	const artifact = await ctx.db.get(artifactId);
	if (artifact === null || artifact.publisherId !== promotion.publisherId) {
		throw new ConvexError({ code: 'NOT_FOUND' });
	}
	const latest = await ctx.db
		.query('publicationRevisions')
		.withIndex('by_promotion_number', (q) => q.eq('promotionId', promotionId))
		.order('desc')
		.first();
	const revisionId = await ctx.db.insert('publicationRevisions', {
		promotionId,
		publisherId: promotion.publisherId,
		number: (latest?.number ?? 0) + 1,
		title,
		preheader,
		artifactId,
		publishedBy,
		publishedAt: Date.now()
	});
	if (current) await ctx.db.patch(promotionId, { currentRevisionId: revisionId });
	return revisionId;
}
