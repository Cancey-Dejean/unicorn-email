import { v, type Infer } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { query, type QueryCtx } from './_generated/server';
import { activeSubscription, approvedAndUnfollowed } from './subscriptions';
import { getUser } from './lib/auth';
import { contentLinkResult, linkExpiry, signedContentLink } from './lib/contentLinks';
import { signedInteractiveLink } from './lib/interactiveLinks';

// Public brand pages (issue 163). Anyone may call these, signed in or not, so each is marked
// `// auth: public`. They show only approved publishers and, of those, only promotions that are
// public, active and actually sent, at their current revision (PLAN.md, "Authorization rules"
// 6). Anything else, a guessed ID included, reads exactly like something that doesn't exist.
// Nothing about followers or subscribers is returned, beyond whether the caller follows.

/** A brand as the public pages show it. */
const brandCard = v.object({
	_id: v.id('publishers'),
	name: v.string(),
	slug: v.string(),
	category: v.string(),
	description: v.string(),
	cadence: v.optional(v.string()),
	/** Verified (issue 65): readers see the mark beside the name. */
	verified: v.boolean()
});

function toCard(p: Doc<'publishers'>): Infer<typeof brandCard> {
	return {
		_id: p._id,
		name: p.name,
		slug: p.slug,
		category: p.category,
		description: p.description,
		cadence: p.cadence,
		verified: p.verifiedAt !== undefined
	};
}

/** A public email in a brand's list: its current revision's title, preheader and send time. */
const publicEmail = v.object({
	_id: v.id('promotions'),
	title: v.string(),
	preheader: v.string(),
	publishedAt: v.number()
});

/** The approved publisher with this slug, or null. */
async function approvedBySlug(ctx: QueryCtx, slug: string) {
	const publisher = await ctx.db
		.query('publishers')
		.withIndex('by_slug', (q) => q.eq('slug', slug))
		.first();
	return publisher?.status === 'approved' ? publisher : null;
}

/**
 * The promotion's current revision, when the promotion is public, active and has gone out. A
 * scheduled send becomes current only when it starts, and a test send never does, so neither
 * shows here.
 */
async function publicRevision(ctx: QueryCtx, promotion: Doc<'promotions'>) {
	if (promotion.visibility !== 'public' || promotion.status !== 'active') return null;
	if (promotion.currentRevisionId === undefined) return null;
	const revision = await ctx.db.get(promotion.currentRevisionId);
	if (revision === null || revision.test || revision.promotionId !== promotion._id) return null;
	return revision;
}

/** When the revision went out: its campaign's start, or when it was published if it had none. */
async function sentAt(ctx: QueryCtx, revision: Doc<'publicationRevisions'>) {
	const campaigns = await ctx.db
		.query('campaigns')
		.withIndex('by_promotion', (q) => q.eq('promotionId', revision.promotionId))
		.collect();
	return campaigns.find((c) => c.revisionId === revision._id)?.startedAt ?? revision.publishedAt;
}

/** The publisher's public emails, newest first. */
async function publicEmails(
	ctx: QueryCtx,
	publisherId: Id<'publishers'>
): Promise<Infer<typeof publicEmail>[]> {
	const promotions = await ctx.db
		.query('promotions')
		.withIndex('by_publisher_visibility', (q) =>
			q.eq('publisherId', publisherId).eq('visibility', 'public')
		)
		.collect();
	const emails = await Promise.all(
		promotions.map(async (promotion) => {
			const revision = await publicRevision(ctx, promotion);
			return (
				revision && {
					_id: promotion._id,
					title: revision.title,
					preheader: revision.preheader,
					publishedAt: await sentAt(ctx, revision)
				}
			);
		})
	);
	return emails.filter((e) => e !== null).sort((a, b) => b.publishedAt - a.publishedAt);
}

/** Whether the caller, if signed in, follows the publisher. */
async function follows(ctx: QueryCtx, publisherId: Id<'publishers'>) {
	const user = await getUser(ctx);
	return user !== null && (await activeSubscription(ctx, user._id, publisherId)) !== null;
}

/**
 * The Brands directory: every approved publisher, by name, with how many public emails it has
 * and whether the caller follows it, and the categories among them. Replaces
 * `subscriptions.discover` for the page.
 */
export const list = query({
	args: {},
	returns: v.object({
		brands: v.array(
			v.object({ brand: brandCard, publicEmails: v.number(), following: v.boolean() })
		),
		categories: v.array(v.string())
	}),
	handler: async (ctx) => {
		// auth: public — the directory is for everyone; a signed-out caller follows nobody.
		const { approved, unfollowed } = await approvedAndUnfollowed(ctx);
		const unfollowedIds = new Set(unfollowed.map((p) => p._id));
		const brands = await Promise.all(
			approved.map(async (publisher) => ({
				brand: toCard(publisher),
				publicEmails: (await publicEmails(ctx, publisher._id)).length,
				following: !unfollowedIds.has(publisher._id)
			}))
		);
		const categories = [...new Set(approved.map((p) => p.category))].sort((a, b) =>
			a.localeCompare(b)
		);
		return { brands, categories };
	}
});

/** One approved brand and its public emails, newest first. Null for any other slug. */
export const brand = query({
	args: { slug: v.string() },
	returns: v.union(
		v.null(),
		v.object({ brand: brandCard, following: v.boolean(), emails: v.array(publicEmail) })
	),
	handler: async (ctx, { slug }) => {
		// auth: public — a brand page shows only what its publisher made public.
		const publisher = await approvedBySlug(ctx, slug);
		if (publisher === null) return null;
		return {
			brand: toCard(publisher),
			following: await follows(ctx, publisher._id),
			emails: await publicEmails(ctx, publisher._id)
		};
	}
});

/**
 * One public email of an approved brand and the stored sanitized artifact of its current
 * revision, for `PromotionFrame`. The content is resolved here from the promotion; no revision
 * or artifact ID is accepted. Null unless the promotion is the brand's, public, active and sent.
 */
export const promotion = query({
	args: { slug: v.string(), promotionId: v.string() },
	returns: v.union(
		v.null(),
		v.object({ brand: brandCard, email: publicEmail, html: v.string(), css: v.string() })
	),
	handler: async (ctx, { slug, promotionId }) => {
		// auth: public — a shared email link works signed out; only public emails resolve.
		const publisher = await approvedBySlug(ctx, slug);
		const id = ctx.db.normalizeId('promotions', promotionId);
		const promotion = publisher && id && (await ctx.db.get(id));
		if (!publisher || !promotion || promotion.publisherId !== publisher._id) return null;
		const revision = await publicRevision(ctx, promotion);
		const artifact = revision && (await ctx.db.get(revision.artifactId));
		if (!revision || !artifact || artifact.publisherId !== publisher._id) return null;
		return {
			brand: toCard(publisher),
			email: {
				_id: promotion._id,
				title: revision.title,
				preheader: revision.preheader,
				publishedAt: await sentAt(ctx, revision)
			},
			html: artifact.html,
			css: artifact.css
		};
	}
});

/**
 * A signed link to one public email on the content origin (issue 61), for `window`, the hour on
 * the caller's device (see `linkExpiry`). The same rules as `promotion`: null unless the promotion
 * is the brand's, public, active and sent, and also when the window isn't current or the
 * deployment has no signing secret.
 */
export const contentLink = query({
	args: { slug: v.string(), promotionId: v.string(), window: v.number() },
	returns: contentLinkResult,
	handler: async (ctx, { slug, promotionId, window }) => {
		// auth: public — public emails only, as `promotion`.
		const expires = linkExpiry(window, Date.now());
		const publisher = await approvedBySlug(ctx, slug);
		const id = ctx.db.normalizeId('promotions', promotionId);
		const promotion = expires !== null && publisher && id && (await ctx.db.get(id));
		if (!publisher || !promotion || promotion.publisherId !== publisher._id) return null;
		const revision = await publicRevision(ctx, promotion);
		if (!revision || expires === null) return null;
		return signedContentLink(ctx, {
			promotionId: promotion._id,
			artifactId: revision.artifactId,
			expires
		});
	}
});

/**
 * A signed link to one public email's interactive version on the frames server (ADR-004,
 * issue 76), by the same rules as `contentLink`. Null when there's none to show
 * (`signedInteractiveLink` says when); the page then shows the static version.
 */
export const interactiveLink = query({
	args: { slug: v.string(), promotionId: v.string(), window: v.number() },
	returns: contentLinkResult,
	handler: async (ctx, { slug, promotionId, window }) => {
		// auth: public — public emails only, as `promotion`.
		const expires = linkExpiry(window, Date.now());
		const publisher = await approvedBySlug(ctx, slug);
		const id = ctx.db.normalizeId('promotions', promotionId);
		const promotion = expires !== null && publisher && id && (await ctx.db.get(id));
		if (!publisher || !promotion || promotion.publisherId !== publisher._id) return null;
		const revision = await publicRevision(ctx, promotion);
		if (!revision || expires === null) return null;
		return signedInteractiveLink(ctx, { promotionId: promotion._id, revision, expires });
	}
});
