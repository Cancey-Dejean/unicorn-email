import { ConvexError } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import type { MutationCtx } from './_generated/server';
import { afterDelivery } from './notifications';
import { activeSubscription } from './subscriptions';
import { change, inboxChanged } from './lib/inboxCounts';
import { wants } from './lib/topics';

/**
 * Delivers a campaign to one subscriber, at most once. Convex has no unique constraints, so
 * `by_campaign_subscriber` is checked here, and mutations are serializable transactions, so a
 * retried or concurrent call returns the existing delivery instead of inserting another.
 *
 * Consent is re-checked now (PLAN.md, "Consent and privacy"): returns null, delivering nothing,
 * unless the subscriber has an active subscription to the campaign's publisher, and, for a send
 * about some topics, asked for one of them or gets everything (issue 79). A muted
 * subscription (issue 72) delivers straight to Archive, unread. Everything the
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
	if (await erasedFrom(ctx, campaignId, subscriberId)) return null;

	const campaign = await ctx.db.get(campaignId);
	if (campaign === null) throw new ConvexError({ code: 'NOT_FOUND' });
	const subscription = await activeSubscription(ctx, subscriberId, campaign.publisherId);
	if (subscription === null || !wants(subscription.topics, campaign.topics)) return null;

	const revision = await ctx.db.get(campaign.revisionId);
	const publisher = await ctx.db.get(campaign.publisherId);
	if (revision === null || publisher === null) throw new ConvexError({ code: 'NOT_FOUND' });
	return await insertDelivery(ctx, { campaign, revision, publisher, subscription });
}

/** Whether the subscriber got this campaign and permanently deleted it before it had all gone out. */
export async function erasedFrom(
	ctx: MutationCtx,
	campaignId: Id<'campaigns'>,
	subscriberId: Id<'users'>
) {
	const erased = await ctx.db
		.query('erasedDeliveries')
		.withIndex('by_campaign_subscriber', (q) =>
			q.eq('campaignId', campaignId).eq('subscriberId', subscriberId)
		)
		.first();
	return erased !== null;
}

/**
 * Inserts the delivery, for a caller that has already checked it isn't there and that
 * `subscription` is active and wants the campaign's topics, in this same transaction: the fan-out, which reads each batch's
 * active subscriptions and its campaign, revision and publisher once (issue 80). `revision` is the
 * campaign's, or, while it tests two subjects (issue 79), the one this subscriber tests.
 */
export async function insertDelivery(
	ctx: MutationCtx,
	{
		campaign,
		revision,
		publisher,
		subscription
	}: {
		campaign: Doc<'campaigns'>;
		revision: Doc<'publicationRevisions'>;
		publisher: Doc<'publishers'>;
		subscription: Doc<'subscriptions'>;
	}
): Promise<Id<'inboxDeliveries'>> {
	const flags = {
		read: false,
		favorite: false,
		archived: subscription.muted === true,
		hidden: false
	};
	const deliveryId = await ctx.db.insert('inboxDeliveries', {
		subscriberId: subscription.subscriberId,
		publisherId: campaign.publisherId,
		campaignId: campaign._id,
		promotionId: campaign.promotionId,
		revisionId: revision._id,
		receivedAt: Date.now(),
		title: revision.title,
		preheader: revision.preheader,
		publisherName: publisher.name,
		searchText: `${revision.title} ${publisher.name}`,
		read: false,
		favorite: false,
		// A muted publisher's promotions skip the inbox for Archive (issue 72).
		archived: subscription.muted === true,
		hidden: false
	});
	await inboxChanged(ctx, subscription.subscriberId, change(null, flags));
	// A browser notification, if they chose one for this publisher (issue 71) and haven't muted it.
	await afterDelivery(ctx, subscription, deliveryId);
	return deliveryId;
}
