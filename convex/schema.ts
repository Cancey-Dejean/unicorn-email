import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export const publisherStatus = v.union(
	v.literal('pending'),
	v.literal('approved'),
	v.literal('suspended')
);

export const membershipRole = v.union(v.literal('owner'), v.literal('designer'));

export const auditAction = v.union(
	v.literal('publisher.approved'),
	v.literal('publisher.suspended'),
	v.literal('publisher.reinstated'),
	v.literal('promotion.removed'),
	v.literal('promotion.restored')
);

// Clerk establishes identity; these tables establish permissions (PLAN.md, "Roles").
export default defineSchema({
	/** One row per Clerk user, created by the Clerk webhook or on the first authenticated call. */
	users: defineTable({
		/** `identity.tokenIdentifier`: issuer plus subject, unique across auth providers. */
		tokenIdentifier: v.string(),
		/** Clerk user ID (`identity.subject`), which is what Clerk's webhooks carry. */
		clerkId: v.string(),
		email: v.optional(v.string()),
		name: v.optional(v.string()),
		imageUrl: v.optional(v.string())
	})
		.index('by_token', ['tokenIdentifier'])
		.index('by_clerk_id', ['clerkId']),

	/** Platform-wide roles. Having a row is what makes someone a SuperAdmin. */
	platformRoles: defineTable({
		userId: v.id('users'),
		role: v.literal('superadmin')
	}).index('by_user', ['userId']),

	publishers: defineTable({
		name: v.string(),
		slug: v.string(),
		status: publisherStatus,
		category: v.string(),
		/** "What will you publish?" from the application. */
		description: v.string(),
		website: v.optional(v.string()),
		cadence: v.optional(v.string()),
		/** Who applied. */
		createdBy: v.id('users'),
		/** Why, when suspended. */
		statusReason: v.optional(v.string()),
		statusChangedAt: v.optional(v.number())
	})
		.index('by_slug', ['slug'])
		.index('by_status', ['status']),

	/** Who may act for a publisher. Unique per (publisher, user): see `memberships.add`. */
	publisherMemberships: defineTable({
		publisherId: v.id('publishers'),
		userId: v.id('users'),
		role: membershipRole
	})
		.index('by_publisher_user', ['publisherId', 'userId'])
		.index('by_user', ['userId']),

	/** Append-only record of SuperAdmin actions. Never updated or deleted. */
	auditEvents: defineTable({
		actorId: v.id('users'),
		action: auditAction,
		/** The publisher acted on, or the publisher of the promotion acted on. */
		publisherId: v.id('publishers'),
		/** The promotion, for promotion actions. A string until the promotions table exists (Phase 3). */
		promotionId: v.optional(v.string()),
		reason: v.optional(v.string()),
		note: v.optional(v.string())
	}).index('by_publisher', ['publisherId'])
});
