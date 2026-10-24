import { ConvexError } from 'convex/values';
import type { Id } from './_generated/dataModel';
import type { MutationCtx } from './_generated/server';
import { activeSubscription } from './subscriptions';

/**
 * Delivers a campaign to one subscriber, at most once. Convex has no unique constraints, so
 * `by_campaign_subscriber` is checked here, and mutations are serializable transactions, so a
 * retried or concurrent call returns the existing delivery instead of inserting another.
 *
 * Consent is re-checked now (PLAN.md, "Consent and privacy"): returns null, delivering nothing,
 * unless the subscriber has an active subscription to the campaign's publisher. Everything the
 * delivery shows is taken from the campaign's revision, never from the caller.
 */
export async function deliver(
	ctx: MutationCtx,
	{ campaignId, subscriberId }: { campaignId: Id<'campaigns'>; subscriberId: Id<'users'> }
): Promise<Id<'inboxDeliveries'> | null> {
	const existing = await ctx.db
		.query('inboxDeliveries')
		.withIndex('by_campaign_subscriber', (q) =>
			q.eq('campaignId', campaignId).eq('subscriberId', subscriberId)
		)
		.unique();
	if (existing) return existing._id;

	const campaign = await ctx.db.get(campaignId);
	if (campaign === null) throw new ConvexError({ code: 'NOT_FOUND' });
	if ((await activeSubscription(ctx, subscriberId, campaign.publisherId)) === null) return null;

	const revision = await ctx.db.get(campaign.revisionId);
	const publisher = await ctx.db.get(campaign.publisherId);
	if (revision === null || publisher === null) throw new ConvexError({ code: 'NOT_FOUND' });

	return await ctx.db.insert('inboxDeliveries', {
		subscriberId,
		publisherId: campaign.publisherId,
		campaignId,
		promotionId: campaign.promotionId,
		revisionId: campaign.revisionId,
		receivedAt: Date.now(),
		title: revision.title,
		preheader: revision.preheader,
		publisherName: publisher.name,
		searchText: `${revision.title} ${publisher.name}`,
		read: false,
		favorite: false,
		archived: false,
		hidden: false
	});
}
