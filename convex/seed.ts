import { v } from 'convex/values';
import { sources } from '../designs/mock/promotions/sources.generated';
import type { Id } from './_generated/dataModel';
import { internalMutation, type MutationCtx } from './_generated/server';
import { deliver } from './deliveries';
import { followersChanged } from './lib/followers';
import { topicChoiceChanged } from './lib/topicCounts';
import {
	adminTestPublisher,
	coreFlowPublisher,
	seedPeople,
	seedApplications,
	seedPromotions,
	seedPublishers,
	seedSends,
	seedSubscriptions,
	seedTemplates,
	type SeedPerson
} from './lib/seedData';
import { addMembership } from './memberships';
import { publishRevision, storeArtifact } from './promotions';
import { recordConsent } from './subscriptions';
import { insertTemplate } from './templates';
import { upsertClerkUser } from './users';
import { change, inboxChanged } from './lib/inboxCounts';

/** The Clerk user ID of each seed person. */
const clerkIds = v.object({
	admin: v.string(),
	alderOakDesigner: v.string(),
	northwindDesigner: v.string(),
	subscriberOne: v.string(),
	subscriberTwo: v.string(),
	coreFlowDesigner: v.string(),
	coreFlowSubscriber: v.string(),
	publicPagesDesigner: v.string()
} satisfies Record<SeedPerson, unknown>);

/**
 * Writes the seed people, publishers, memberships and the SuperAdmin role (issue 34), the
 * subscribers' follows, promotions and inbox deliveries (issue 40), the designers' templates
 * and drafts (issue 42), and publisher applications for the admin to review (issue 53). Returns each draft's template ID, for the editor's URL. Run it
 * through `vp run seed`, which creates the people in Clerk first and passes their Clerk IDs.
 * Everything is looked up before it is inserted, so running it again changes nothing.
 * Internal, so only the CLI with deploy access can call it.
 */
export const run = internalMutation({
	args: { clerkIds },
	returns: v.array(v.object({ draft: v.string(), templateId: v.id('templates') })),
	handler: async (ctx, args) => {
		const ids = {} as Record<SeedPerson, Id<'users'>>;
		for (const [key, person] of Object.entries(seedPeople) as [
			SeedPerson,
			(typeof seedPeople)[SeedPerson]
		][]) {
			ids[key] = await upsertClerkUser(ctx, {
				clerkId: args.clerkIds[key],
				email: person.email,
				name: `${person.firstName} ${person.lastName}`
			});
		}

		const publisherIds = {} as Record<(typeof seedPublishers)[number]['slug'], Id<'publishers'>>;
		for (const publisher of seedPublishers) {
			const { owner, ...fields } = 'owner' in publisher ? publisher : { ...publisher, owner: null };
			const existing = await ctx.db
				.query('publishers')
				.withIndex('by_slug', (q) => q.eq('slug', fields.slug))
				.unique();
			const publisherId =
				existing?._id ??
				(await ctx.db.insert('publishers', {
					...fields,
					status: 'approved',
					createdBy: ids[owner ?? 'admin'],
					// Verified, so their sends go out without review, as the e2e tests expect (issue 64).
					verifiedAt: Date.now()
				}));
			if (existing && existing.verifiedAt === undefined) {
				await ctx.db.patch(publisherId, { verifiedAt: Date.now() });
			}
			if (owner) await addMembership(ctx, { publisherId, userId: ids[owner], role: 'owner' });
			if (fields.slug === coreFlowPublisher.slug) {
				await ctx.db.patch(publisherId, { publishLimit: coreFlowPublisher.publishLimit });
			}
			publisherIds[fields.slug] = publisherId;
		}

		for (const [fields, status] of [
			...seedApplications.map((application) => [application, 'pending'] as const),
			[adminTestPublisher, 'approved'] as const
		]) {
			const existing = await ctx.db
				.query('publishers')
				.withIndex('by_slug', (q) => q.eq('slug', fields.slug))
				.unique();
			if (existing === null) {
				await ctx.db.insert('publishers', { ...fields, status, createdBy: ids.admin });
			}
		}

		const adminRole = await ctx.db
			.query('platformRoles')
			.withIndex('by_user', (q) => q.eq('userId', ids.admin))
			.first();
		if (adminRole === null) {
			await ctx.db.insert('platformRoles', { userId: ids.admin, role: 'superadmin' });
		}

		await seedInbox(ctx, ids, publisherIds);
		return await seedStudio(ctx, ids, publisherIds);
	}
});

/** Each designer's gallery template and a promotion draft started from it. */
async function seedStudio(
	ctx: MutationCtx,
	ids: Record<SeedPerson, Id<'users'>>,
	publisherIds: Record<(typeof seedPublishers)[number]['slug'], Id<'publishers'>>
) {
	const drafts: { draft: string; templateId: Id<'templates'> }[] = [];
	for (const { publisher, name, source, draft } of seedTemplates) {
		const publisherId = publisherIds[publisher];
		const owner = seedPublishers.find((p) => p.slug === publisher);
		const userId = ids[owner && 'owner' in owner ? owner.owner : 'admin'];
		const gallery = await ctx.db
			.query('templates')
			.withIndex('by_publisher_promotion', (q) =>
				q.eq('publisherId', publisherId).eq('promotionId', undefined)
			)
			.collect();
		const templateId =
			gallery.find((t) => t.name === name)?._id ??
			(await insertTemplate(ctx, { publisherId, name, ...sources[source] }, 'Created', userId));

		const started = await ctx.db
			.query('templates')
			.withIndex('by_started_from', (q) => q.eq('startedFrom', templateId))
			.collect();
		let draftId = started.find((t) => t.name === draft)?._id;
		if (draftId === undefined) {
			const promotionId = await ctx.db.insert('promotions', {
				publisherId,
				title: draft,
				createdBy: userId,
				status: 'active'
			});
			draftId = await insertTemplate(
				ctx,
				{ publisherId, name: draft, ...sources[source], promotionId, startedFrom: templateId },
				`Started from “${name}”`,
				userId
			);
		}
		drafts.push({ draft, templateId: draftId });
	}
	return drafts;
}

/**
 * Follows, the reviewed mock promotions (`seedPromotions`) and the sends in `seedSends`. Deliveries get their
 * seeded state only when first inserted, so running the seed again keeps what a tester changed.
 */
async function seedInbox(
	ctx: MutationCtx,
	ids: Record<SeedPerson, Id<'users'>>,
	publisherIds: Record<(typeof seedPublishers)[number]['slug'], Id<'publishers'>>
) {
	// Only subscriptions this run creates are revoked, after the sends, so unfollowing keeps
	// the deliveries received before it.
	const toRevoke: Id<'subscriptions'>[] = [];
	for (const [subscriber, follows] of Object.entries(seedSubscriptions) as [
		keyof typeof seedSubscriptions,
		(typeof seedSubscriptions)[keyof typeof seedSubscriptions]
	][]) {
		for (const { publisher, unfollowed } of follows) {
			const subscriberId = ids[subscriber];
			const publisherId = publisherIds[publisher];
			const any = await ctx.db
				.query('subscriptions')
				.withIndex('by_subscriber_publisher', (q) =>
					q.eq('subscriberId', subscriberId).eq('publisherId', publisherId)
				)
				.first();
			if (any) continue;
			const id = await recordConsent(ctx, { subscriberId, publisherId, source: 'seed' });
			if (unfollowed) toRevoke.push(id);
		}
	}

	const promotions = {} as Record<
		(typeof seedPromotions)[number]['source'],
		{ promotionId: Id<'promotions'>; revisionId: Id<'publicationRevisions'> }
	>;
	for (const seeded of seedPromotions) {
		const { source, publisher, title, preheader } = seeded;
		const visibility = 'visibility' in seeded ? seeded.visibility : undefined;
		const publisherId = publisherIds[publisher];
		const createdBy = (await ctx.db.get(publisherId))!.createdBy;
		const existing = (
			await ctx.db
				.query('promotions')
				.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
				.collect()
		).find((p) => p.title === title && p.currentRevisionId !== undefined);
		if (existing) {
			if (existing.visibility !== visibility) await ctx.db.patch(existing._id, { visibility });
			// The first promotion from a source is the one `seedSends` sends.
			promotions[source] ??= {
				promotionId: existing._id,
				revisionId: existing.currentRevisionId!
			};
			continue;
		}
		const promotionId = await ctx.db.insert('promotions', {
			publisherId,
			title,
			createdBy,
			status: 'active',
			visibility
		});
		const artifactId = await storeArtifact(ctx, { publisherId, ...sources[source] });
		const revisionId = await publishRevision(ctx, {
			promotionId,
			artifactId,
			title,
			preheader,
			publishedBy: createdBy
		});
		promotions[source] ??= { promotionId, revisionId };
	}

	// The nth send of a promotion is its nth campaign, oldest campaign first.
	const sendCounts: Partial<Record<string, number>> = {};
	const now = Date.now();
	for (const { promotion, hoursAgo, to } of seedSends) {
		const { promotionId, revisionId } = promotions[promotion];
		const publisherId = (await ctx.db.get(promotionId))!.publisherId;
		const nth = sendCounts[promotion] ?? 0;
		sendCounts[promotion] = nth + 1;
		const campaigns = (
			await ctx.db
				.query('campaigns')
				.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
				.collect()
		).filter((c) => c.promotionId === promotionId);
		const campaignId =
			campaigns[nth]?._id ??
			(await ctx.db.insert('campaigns', {
				publisherId,
				promotionId,
				revisionId,
				createdBy: (await ctx.db.get(promotionId))!.createdBy,
				status: 'published',
				idempotencyKey: `seed:${promotion}:${nth}`,
				audience: 0,
				delivered: 0,
				startedAt: now - hoursAgo * 3_600_000,
				finishedAt: now - hoursAgo * 3_600_000
			}));

		for (const [subscriber, state] of Object.entries(to) as [
			keyof typeof to,
			NonNullable<(typeof to)[keyof typeof to]>
		][]) {
			const subscriberId = ids[subscriber];
			const already = await ctx.db
				.query('inboxDeliveries')
				.withIndex('by_campaign_subscriber', (q) =>
					q.eq('campaignId', campaignId).eq('subscriberId', subscriberId)
				)
				.unique();
			if (already) continue;
			const deliveryId = await deliver(ctx, { campaignId, subscriberId });
			if (deliveryId === null) continue;
			const fresh = (await ctx.db.get(deliveryId))!;
			await ctx.db.patch(deliveryId, { receivedAt: now - hoursAgo * 3_600_000, ...state });
			await inboxChanged(ctx, subscriberId, change(fresh, { ...fresh, ...state }));
		}
		// Totals as the fan-out would have counted them.
		const delivered = (
			await ctx.db
				.query('inboxDeliveries')
				.withIndex('by_campaign_subscriber', (q) => q.eq('campaignId', campaignId))
				.collect()
		).length;
		await ctx.db.patch(campaignId, { audience: delivered, delivered });
	}

	for (const id of toRevoke) {
		const subscription = (await ctx.db.get(id))!;
		await ctx.db.patch(id, { revokedAt: now });
		await followersChanged(ctx, subscription.publisherId, -1);
		await topicChoiceChanged(ctx, subscription, -1);
	}
}
