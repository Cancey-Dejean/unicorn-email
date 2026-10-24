import { ConvexError } from 'convex/values';
import type { Id } from './_generated/dataModel';
import type { MutationCtx } from './_generated/server';

/**
 * Stores sanitized promotion content for a publisher. Content must already have passed the
 * server-side sanitizer (Phase 4); until then only reviewed seed content may be passed in.
 * A publisher's identical content is stored once: the existing artifact is returned.
 */
export async function storeArtifact(
	ctx: MutationCtx,
	{ publisherId, html, css }: { publisherId: Id<'publishers'>; html: string; css: string }
): Promise<Id<'renderArtifacts'>> {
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
 * Publishes a new immutable revision of a promotion, numbered one past the latest, and makes it
 * the promotion's current revision. Earlier revisions are never changed. The artifact must
 * belong to the promotion's publisher.
 */
export async function publishRevision(
	ctx: MutationCtx,
	{
		promotionId,
		artifactId,
		title,
		preheader,
		publishedBy
	}: {
		promotionId: Id<'promotions'>;
		artifactId: Id<'renderArtifacts'>;
		title: string;
		preheader: string;
		publishedBy: Id<'users'>;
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
	await ctx.db.patch(promotionId, { currentRevisionId: revisionId });
	return revisionId;
}

async function sha256(text: string): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}
