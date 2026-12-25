// Updating a sent promotion without sending it again (design 37). A campaign's `revisionId`, its
// subject test's and each delivery's stay the ones that went out, which reports and counts rely
// on. `update` on the campaign names the revision those deliveries show now, so an update writes
// one row however many followers have it, and touches nobody's read state.
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';

type Ctx = QueryCtx | MutationCtx;

/** Of a promotion's campaigns, newest first, the one an update changes; null when none is out. */
export function updatable(campaigns: Doc<'campaigns'>[]) {
	// A send called off or refused before anyone got it leaves the one before as the latest.
	const latest = campaigns.find(
		(c) => c.delivered > 0 || (c.status !== 'canceled' && c.status !== 'rejected')
	);
	return latest?.status === 'published' ? latest : null;
}

/** The revision a delivery shows now, and when it was updated, if it was since it was sent. */
export async function shownRevision(ctx: Ctx, delivery: Doc<'inboxDeliveries'>) {
	const campaign = delivery.campaignId ? await ctx.db.get(delivery.campaignId) : null;
	const update = campaign?.update;
	return {
		revision: await ctx.db.get(update?.revisionId ?? delivery.revisionId),
		updatedAt: update?.at
	};
}

/** When the revision went out: its campaign's start, or when it was published if it had none. */
export async function sentAt(ctx: Ctx, revision: Doc<'publicationRevisions'>) {
	const campaigns = await ctx.db
		.query('campaigns')
		.withIndex('by_promotion', (q) => q.eq('promotionId', revision.promotionId))
		.collect();
	const sent = campaigns.find(
		(c) => c.revisionId === revision._id || c.update?.revisionId === revision._id
	);
	return sent?.startedAt ?? revision.publishedAt;
}

/** Shows everyone who got the campaign another revision, from now on. */
export async function applyUpdate(
	ctx: MutationCtx,
	campaign: Doc<'campaigns'>,
	next: {
		revisionId: Id<'publicationRevisions'>;
		draftVersion: number;
		/** The checks' warnings an admin has yet to see, for the moderation queue. */
		warnings: string[];
	}
) {
	await ctx.db.patch(campaign._id, {
		update: { revisionId: next.revisionId, at: Date.now() },
		draftVersion: next.draftVersion,
		pendingUpdate: undefined,
		updateRejected: undefined,
		// About what followers see now, so an earlier version's no longer count.
		warnings: next.warnings.length ? next.warnings : undefined,
		flagged: next.warnings.length ? true : undefined
	});
	await ctx.db.patch(campaign.promotionId, { currentRevisionId: next.revisionId });
}
