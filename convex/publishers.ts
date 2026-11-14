import { ConvexError, v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { internalMutation, mutation, query, type QueryCtx } from './_generated/server';
import { getUser, requireIdentity, requireUser } from './lib/auth';
import {
	maxPublisherDescriptionLength,
	maxPublisherNameLength,
	maxPublisherWebsiteLength,
	publisherCadences,
	publisherCategories,
	slugFor
} from './lib/publisherApplication';
import { spendRate } from './lib/rateLimits';
import { isAllowedUrl } from './lib/sanitize/urls';

// Applying to publish (issue 185). An application is a `pending` publisher. The applicant becomes
// its owner only when an admin approves it (`admin.approve`), so nothing in the studio opens
// before then.

/** Publishers the user applied for, newest first. */
export async function applicationsBy(ctx: QueryCtx, userId: Id<'users'>) {
	return await ctx.db
		.query('publishers')
		.withIndex('by_applied_by', (q) => q.eq('appliedBy', userId))
		.order('desc')
		.collect();
}

async function isMember(ctx: QueryCtx, userId: Id<'users'>) {
	const membership = await ctx.db
		.query('publisherMemberships')
		.withIndex('by_user', (q) => q.eq('userId', userId))
		.first();
	return membership !== null;
}

/**
 * Where the caller stands: free to apply, waiting for review, declined, or already part of a
 * publisher. A declined application shows the admin's reason, never their note.
 */
export const myApplication = query({
	args: {},
	returns: v.union(
		v.object({ state: v.literal('none') }),
		v.object({ state: v.literal('member') }),
		v.object({ state: v.literal('waiting'), name: v.string() }),
		v.object({ state: v.literal('declined'), name: v.string(), reason: v.optional(v.string()) })
	),
	handler: async (ctx) => {
		await requireIdentity(ctx);
		// Signed in, but `users.ensureUser` hasn't created their row yet: nothing applied for yet.
		const user = await getUser(ctx);
		if (user === null) return { state: 'none' as const };
		if (await isMember(ctx, user._id)) return { state: 'member' as const };
		const latest: Doc<'publishers'> | undefined = (await applicationsBy(ctx, user._id))[0];
		if (latest?.status === 'pending') return { state: 'waiting' as const, name: latest.name };
		if (latest?.status === 'suspended') {
			return { state: 'declined' as const, name: latest.name, reason: latest.statusReason };
		}
		return { state: 'none' as const };
	}
});

function required(value: string, field: string, max: number) {
	const trimmed = value.trim();
	if (!trimmed || trimmed.length > max) throw new ConvexError({ code: 'INVALID', field, max });
	return trimmed;
}

/**
 * Sends an application. Refused with `ALREADY_PUBLISHER` for someone already part of a publisher,
 * `ALREADY_APPLIED` while one is waiting, `INVALID` naming a bad field, and `RATE_LIMITED`.
 */
export const apply = mutation({
	args: {
		name: v.string(),
		category: v.string(),
		description: v.string(),
		cadence: v.optional(v.string()),
		website: v.optional(v.string())
	},
	returns: v.id('publishers'),
	handler: async (ctx, args) => {
		const user = await requireUser(ctx);
		if (await isMember(ctx, user._id)) throw new ConvexError({ code: 'ALREADY_PUBLISHER' });
		const applications = await applicationsBy(ctx, user._id);
		if (applications.some((a) => a.status === 'pending')) {
			throw new ConvexError({ code: 'ALREADY_APPLIED' });
		}
		const name = required(args.name, 'name', maxPublisherNameLength);
		const description = required(args.description, 'description', maxPublisherDescriptionLength);
		if (!(publisherCategories as readonly string[]).includes(args.category)) {
			throw new ConvexError({ code: 'INVALID', field: 'category' });
		}
		const cadence = args.cadence?.trim() || undefined;
		if (cadence !== undefined && !(publisherCadences as readonly string[]).includes(cadence)) {
			throw new ConvexError({ code: 'INVALID', field: 'cadence' });
		}
		const website = args.website?.trim() || undefined;
		if (
			website !== undefined &&
			(website.length > maxPublisherWebsiteLength || !isAllowedUrl(website, 'link'))
		) {
			throw new ConvexError({ code: 'INVALID', field: 'website' });
		}
		await spendRate(ctx, 'apply', user._id);

		// Two publishers can share a name, but never an address.
		const base = slugFor(name);
		let slug = base;
		for (let n = 2; ; n++) {
			const taken = await ctx.db
				.query('publishers')
				.withIndex('by_slug', (q) => q.eq('slug', slug))
				.first();
			if (taken === null) break;
			slug = `${base}-${n}`;
		}
		return await ctx.db.insert('publishers', {
			name,
			slug,
			status: 'pending',
			category: args.category,
			description,
			cadence,
			website,
			createdBy: user._id,
			appliedBy: user._id
		});
	}
});

/**
 * One-off, for issue 64: verifies every publisher created before `before` (a time in ms), so
 * publishers that existed when the review gate arrived keep publishing without review. Publishers
 * created after it start unverified, as new ones do. Run once per deployment:
 * `bunx convex run publishers:verifyExisting '{"before": <ms>}'`.
 */
export const verifyExisting = internalMutation({
	args: { before: v.number() },
	returns: v.number(),
	handler: async (ctx, { before }) => {
		let verified = 0;
		for (const publisher of await ctx.db.query('publishers').collect()) {
			if (publisher._creationTime >= before || publisher.verifiedAt !== undefined) continue;
			await ctx.db.patch(publisher._id, { verifiedAt: Date.now() });
			verified += 1;
		}
		return verified;
	}
});
