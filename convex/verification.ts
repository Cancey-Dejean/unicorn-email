import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import {
	action,
	internalMutation,
	mutation,
	query,
	type MutationCtx,
	type QueryCtx
} from './_generated/server';
import { isManager, managerRoles, requirePublisherMember } from './lib/auth';
import { maxPublisherWebsiteLength } from './lib/publisherApplication';
import { spendRate } from './lib/rateLimits';
import { isAllowedUrl } from './lib/sanitize/urls';
import { domainOf, htmlHasToken, newToken, txtHasToken } from './lib/verification';
import { verificationStatus } from './schema';

// Publisher verification (issue 65, design 16 option 2, "Three steps"). A publisher's owner or admin asks
// to be verified for their website's domain and gets a code; they add it as a TXT record on the
// domain or a meta tag on its home page, then Check looks for it. Once found, the request waits
// in the moderation queue for an admin to verify or decline it (`admin.verify`,
// `admin.declineVerification`). Verified publishers' sends skip review (issue 64).

type Ctx = QueryCtx | MutationCtx;

async function requestFor(ctx: Ctx, publisherId: Id<'publishers'>) {
	return await ctx.db
		.query('publisherVerifications')
		.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
		.unique();
}

const request = v.object({
	domain: v.string(),
	token: v.string(),
	status: verificationStatus,
	checkedAt: v.optional(v.number()),
	foundBy: v.optional(v.union(v.literal('dns'), v.literal('meta'))),
	decidedAt: v.optional(v.number()),
	reason: v.optional(v.string())
});

/** Where the publisher stands, for the studio's Get verified page. Members only. */
export const mine = query({
	args: { publisherId: v.id('publishers') },
	returns: v.object({
		name: v.string(),
		website: v.optional(v.string()),
		/** The domain its website would verify, or null when it has none that can be. */
		domain: v.union(v.string(), v.null()),
		verifiedAt: v.optional(v.number()),
		/** Only an owner or admin can ask. */
		canAsk: v.boolean(),
		request: v.union(request, v.null())
	}),
	handler: async (ctx, { publisherId }) => {
		const { membership } = await requirePublisherMember(ctx, publisherId);
		const publisher = (await ctx.db.get(publisherId))!;
		const found = await requestFor(ctx, publisherId);
		return {
			name: publisher.name,
			website: publisher.website,
			domain: domainOf(publisher.website),
			verifiedAt: publisher.verifiedAt,
			canAsk: isManager(membership.role) && publisher.status === 'approved',
			request: found && {
				domain: found.domain,
				token: found.token,
				status: found.status,
				checkedAt: found.checkedAt,
				foundBy: found.foundBy,
				decidedAt: found.decidedAt,
				reason: found.reason
			}
		};
	}
});

/**
 * Ask to be verified, step 1. Gives the publisher a code for its website's domain; `website`
 * sets the website first, for a publisher that applied without one or has moved. Asking again
 * after a decline, or for another domain, starts over with a new code. Owners and admins only.
 */
export const ask = mutation({
	args: { publisherId: v.id('publishers'), website: v.optional(v.string()) },
	returns: v.null(),
	handler: async (ctx, { publisherId, website }) => {
		const { user } = await requirePublisherMember(ctx, publisherId, managerRoles);
		const publisher = (await ctx.db.get(publisherId))!;
		if (publisher.status !== 'approved') throw new ConvexError({ code: 'WRONG_STATUS' });
		if (publisher.verifiedAt !== undefined) return null;

		let site = publisher.website;
		if (website !== undefined) {
			site = website.trim();
			if (
				site.length > maxPublisherWebsiteLength ||
				!isAllowedUrl(/^https?:\/\//i.test(site) ? site : `https://${site}`, 'link') ||
				domainOf(site) === null
			) {
				throw new ConvexError({ code: 'INVALID', field: 'website' });
			}
			if (!/^https?:\/\//i.test(site)) site = `https://${site}`;
			if (site !== publisher.website) await ctx.db.patch(publisherId, { website: site });
		}
		const domain = domainOf(site);
		if (domain === null) throw new ConvexError({ code: 'INVALID', field: 'website' });

		const existing = await requestFor(ctx, publisherId);
		if (existing === null) {
			await ctx.db.insert('publisherVerifications', {
				publisherId,
				domain,
				token: newToken(),
				status: 'waiting',
				requestedBy: user._id
			});
		} else if (existing.domain !== domain || existing.status === 'declined') {
			await ctx.db.replace(existing._id, {
				publisherId,
				domain,
				token: existing.domain === domain ? existing.token : newToken(),
				status: 'waiting',
				requestedBy: user._id
			});
		}
		return null;
	}
});

/**
 * Check, step 2: looks for the code in the domain's TXT records, then on its home page. Found,
 * the request goes to the moderation queue. Owners only; limited per publisher, as each check
 * reaches out to DNS and the website.
 */
export const check = action({
	args: { publisherId: v.id('publishers') },
	returns: v.object({ found: v.boolean() }),
	handler: async (ctx, { publisherId }): Promise<{ found: boolean }> => {
		// `startCheck` checks the caller (requirePublisherMember) and spends the rate limit.
		const started = await ctx.runMutation(internal.verification.startCheck, { publisherId });
		if (started === null) return { found: false };
		const { domain, token } = started;
		const foundBy = (await txtFound(domain, token))
			? 'dns'
			: (await metaFound(domain, token))
				? 'meta'
				: undefined;
		await ctx.runMutation(internal.verification.recordCheck, { publisherId, token, foundBy });
		return { found: foundBy !== undefined };
	}
});

/** The request to look for, when it is waiting; spends one check. */
export const startCheck = internalMutation({
	args: { publisherId: v.id('publishers') },
	returns: v.union(v.object({ domain: v.string(), token: v.string() }), v.null()),
	handler: async (ctx, { publisherId }) => {
		await requirePublisherMember(ctx, publisherId, managerRoles);
		const found = await requestFor(ctx, publisherId);
		if (found === null || found.status !== 'waiting') return null;
		await spendRate(ctx, 'verificationCheck', publisherId);
		return { domain: found.domain, token: found.token };
	}
});

/** What a check found, unless the request changed meanwhile. */
export const recordCheck = internalMutation({
	args: {
		publisherId: v.id('publishers'),
		token: v.string(),
		foundBy: v.optional(v.union(v.literal('dns'), v.literal('meta')))
	},
	returns: v.null(),
	handler: async (ctx, { publisherId, token, foundBy }) => {
		const found = await requestFor(ctx, publisherId);
		if (found === null || found.status !== 'waiting' || found.token !== token) return null;
		const now = Date.now();
		await ctx.db.patch(found._id, {
			checkedAt: now,
			...(foundBy ? { status: 'found' as const, foundAt: now, foundBy } : {})
		});
		return null;
	}
});

const lookupTimeoutMs = 8000;
/** The most of a home page read when looking for the tag; it belongs in `<head>`. */
const maxPageBytes = 512 * 1024;

async function txtFound(domain: string, token: string) {
	try {
		const response = await fetch(
			`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=TXT`,
			{
				headers: { accept: 'application/dns-json' },
				signal: AbortSignal.timeout(lookupTimeoutMs)
			}
		);
		return response.ok && txtHasToken(await response.json(), token);
	} catch {
		return false;
	}
}

async function metaFound(domain: string, token: string) {
	try {
		const response = await fetch(`https://${domain}/`, {
			headers: { accept: 'text/html' },
			redirect: 'follow',
			signal: AbortSignal.timeout(lookupTimeoutMs)
		});
		if (!response.ok || !response.body) return false;
		const reader = response.body.getReader();
		const decoder = new TextDecoder();
		let html = '';
		let bytes = 0;
		while (bytes < maxPageBytes) {
			const { done, value } = await reader.read();
			if (done) break;
			bytes += value.byteLength;
			html += decoder.decode(value, { stream: true });
			if (/<\/head>/i.test(html)) break;
		}
		await reader.cancel().catch(() => {});
		return htmlHasToken(html, token);
	} catch {
		return false;
	}
}
