import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import {
	action,
	internalMutation,
	internalQuery,
	mutation,
	query,
	type ActionCtx,
	type MutationCtx,
	type QueryCtx
} from './_generated/server';
import { assertPublishable, checkTemplate } from './checks';
import { requirePublisherMember } from './lib/auth';
import { maxPreheaderLength, maxSubjectLength } from './lib/templateLimits';
import { publishRevision, storeArtifact } from './promotions';
import { campaignStatus } from './schema';

// Publishing (issue 48). Publish runs the prepublish checks and the Tailwind compile on the
// server, from the stored draft, then freezes an immutable revision and artifact and starts the
// fan-out. Only a promotion's own draft can be published, by a member of its publisher, at the
// version the designer saw. Numbers shown to the publisher are totals; nobody is named.

/** Longest idempotency key; clients send a UUID. */
const maxKeyLength = 64;

type Ctx = QueryCtx | MutationCtx;

/** Active followers of a publisher, right now. */
export async function followerCount(ctx: Ctx, publisherId: Id<'publishers'>) {
	return (
		await ctx.db
			.query('subscriptions')
			.withIndex('by_publisher_revoked', (q) =>
				q.eq('publisherId', publisherId).eq('revokedAt', undefined)
			)
			.collect()
	).length;
}

async function byKey(ctx: Ctx, publisherId: Id<'publishers'>, idempotencyKey: string) {
	return await ctx.db
		.query('campaigns')
		.withIndex('by_publisher_key', (q) =>
			q.eq('publisherId', publisherId).eq('idempotencyKey', idempotencyKey)
		)
		.unique();
}

/** The promotion's campaigns, newest first. */
async function campaignsOf(ctx: Ctx, promotionId: Id<'promotions'>) {
	return await ctx.db
		.query('campaigns')
		.withIndex('by_promotion', (q) => q.eq('promotionId', promotionId))
		.order('desc')
		.collect();
}

/**
 * Publishes a promotion's draft to its publisher's followers. `version` is the draft version
 * the designer reviewed: if the draft has changed since, nothing is published (`CHANGED`).
 * Refuses with `CHECKS_FAILED` when a prepublish check blocks. Repeating a request with the same
 * `idempotencyKey` returns the campaign it made.
 */
export const publish = action({
	args: {
		templateId: v.id('templates'),
		version: v.number(),
		subject: v.string(),
		preheader: v.string(),
		idempotencyKey: v.string()
	},
	returns: v.id('campaigns'),
	handler: async (ctx, args): Promise<Id<'campaigns'>> => {
		const draft = await ctx.runQuery(internal.campaigns.draftToPublish, {
			templateId: args.templateId,
			idempotencyKey: args.idempotencyKey
		});
		if (draft.campaignId !== null) return draft.campaignId;
		const css = await checkedCss(ctx, args.templateId, args.version, draft);
		return await ctx.runMutation(internal.campaigns.start, { ...args, css });
	}
});

/**
 * The draft as publishing will read it, and, given a key, the campaign an earlier identical
 * request made.
 */
export const draftToPublish = internalQuery({
	args: { templateId: v.id('templates'), idempotencyKey: v.optional(v.string()) },
	returns: v.object({
		campaignId: v.union(v.id('campaigns'), v.null()),
		html: v.string(),
		css: v.string(),
		version: v.number()
	}),
	handler: async (ctx, { templateId, idempotencyKey }) => {
		const template = await ctx.db.get(templateId);
		if (template === null) throw new ConvexError({ code: 'NOT_FOUND' });
		await requirePublisherMember(ctx, template.publisherId);
		const existing =
			idempotencyKey === undefined ? null : await byKey(ctx, template.publisherId, idempotencyKey);
		return {
			campaignId: existing?._id ?? null,
			html: template.html,
			css: template.css,
			version: template.version
		};
	}
});

/**
 * The draft's CSS ready to store, once the server has run the prepublish checks on the saved
 * draft and compiled Tailwind. Refuses with `CHANGED` when the draft isn't at `version`, the
 * version the designer reviewed, and with `CHECKS_FAILED` when a check blocks.
 */
async function checkedCss(
	ctx: ActionCtx,
	templateId: Id<'templates'>,
	version: number,
	draft: { html: string; css: string; version: number }
): Promise<string> {
	if (draft.version !== version) throw new ConvexError({ code: 'CHANGED' });
	assertPublishable(await checkTemplate(ctx, templateId));
	const compiled = await ctx.runAction(internal.tailwind.compileForPublish, {
		html: draft.html,
		css: draft.css
	});
	if (!compiled.ok) throw new ConvexError({ code: 'CHECKS_FAILED', blocking: ['Tailwind'] });
	return compiled.css;
}

/**
 * Sends the draft, as publishing would freeze it, to the caller's own inbox only (issue 50). It
 * goes through the same checks and sanitizer, as a test revision that is never the promotion's
 * current one, and its delivery belongs to no campaign, so no campaign counts it. Refuses as
 * `publish` does.
 */
export const sendTest = action({
	args: {
		templateId: v.id('templates'),
		version: v.number(),
		subject: v.string(),
		preheader: v.string()
	},
	returns: v.id('inboxDeliveries'),
	handler: async (ctx, args): Promise<Id<'inboxDeliveries'>> => {
		const draft = await ctx.runQuery(internal.campaigns.draftToPublish, {
			templateId: args.templateId
		});
		const css = await checkedCss(ctx, args.templateId, args.version, draft);
		return await ctx.runMutation(internal.campaigns.deliverTest, { ...args, css });
	}
});

function checkSubject(subject: string, preheader: string) {
	const title = subject.trim();
	if (!title || title.length > maxSubjectLength) {
		throw new ConvexError({ code: 'INVALID', field: 'subject', max: maxSubjectLength });
	}
	const line = preheader.trim();
	if (line.length > maxPreheaderLength) {
		throw new ConvexError({ code: 'INVALID', field: 'preheader', max: maxPreheaderLength });
	}
	return { title, preheader: line };
}

/**
 * The draft's promotion, when it may be sent: an active promotion of an approved publisher,
 * with the draft still at the reviewed `version`.
 */
async function promotionToSend(ctx: MutationCtx, template: Doc<'templates'>, version: number) {
	if (template.promotionId === undefined) throw new ConvexError({ code: 'NOT_A_PROMOTION' });
	const promotion = await ctx.db.get(template.promotionId);
	if (promotion === null || promotion.status !== 'active') {
		throw new ConvexError({ code: 'NOT_FOUND' });
	}
	const publisher = (await ctx.db.get(template.publisherId))!;
	if (publisher.status !== 'approved') throw new ConvexError({ code: 'PUBLISHER_INACTIVE' });
	if (template.version !== version) throw new ConvexError({ code: 'CHANGED' });
	return { promotion, publisher };
}

/**
 * Freezes the draft as the promotion's next revision and starts the fan-out, in one
 * transaction. `css` is the draft's CSS as compiled for publishing; the HTML is read here.
 */
export const start = internalMutation({
	args: {
		templateId: v.id('templates'),
		version: v.number(),
		subject: v.string(),
		preheader: v.string(),
		idempotencyKey: v.string(),
		css: v.string()
	},
	returns: v.id('campaigns'),
	handler: async (ctx, args) => {
		const template = await ctx.db.get(args.templateId);
		if (template === null) throw new ConvexError({ code: 'NOT_FOUND' });
		const { publisherId } = template;
		const { user } = await requirePublisherMember(ctx, publisherId);

		const key = args.idempotencyKey;
		if (!key || key.length > maxKeyLength) throw new ConvexError({ code: 'INVALID' });
		// Two identical requests may both get past the action's check; the second ends here.
		const existing = await byKey(ctx, publisherId, key);
		if (existing) return existing._id;

		const { promotion } = await promotionToSend(ctx, template, args.version);
		const latest = (await campaignsOf(ctx, promotion._id))[0];
		if (latest?.status === 'publishing') throw new ConvexError({ code: 'ALREADY_PUBLISHING' });
		const { title, preheader } = checkSubject(args.subject, args.preheader);

		const artifactId = await storeArtifact(ctx, {
			publisherId,
			html: template.html,
			css: args.css
		});
		const revisionId = await publishRevision(ctx, {
			promotionId: promotion._id,
			artifactId,
			title,
			preheader,
			publishedBy: user._id
		});
		const campaignId = await ctx.db.insert('campaigns', {
			publisherId,
			promotionId: promotion._id,
			revisionId,
			createdBy: user._id,
			status: 'publishing',
			idempotencyKey: key,
			draftVersion: template.version,
			audience: await followerCount(ctx, publisherId),
			delivered: 0,
			startedAt: Date.now()
		});
		const jobId = await ctx.db.insert('deliveryJobs', {
			campaignId,
			status: 'running',
			cursor: null,
			batches: 0,
			attempts: 0,
			updatedAt: Date.now()
		});
		await ctx.scheduler.runAfter(0, internal.fanout.run, { jobId });
		return campaignId;
	}
});

/** The test send's revision and its one delivery, to the caller. */
export const deliverTest = internalMutation({
	args: {
		templateId: v.id('templates'),
		version: v.number(),
		subject: v.string(),
		preheader: v.string(),
		css: v.string()
	},
	returns: v.id('inboxDeliveries'),
	handler: async (ctx, args) => {
		const template = await ctx.db.get(args.templateId);
		if (template === null) throw new ConvexError({ code: 'NOT_FOUND' });
		const { publisherId } = template;
		const { user } = await requirePublisherMember(ctx, publisherId);
		const { promotion, publisher } = await promotionToSend(ctx, template, args.version);
		const { title, preheader } = checkSubject(args.subject, args.preheader);

		const artifactId = await storeArtifact(ctx, {
			publisherId,
			html: template.html,
			css: args.css
		});
		const now = Date.now();
		const revisionId = await ctx.db.insert('publicationRevisions', {
			promotionId: promotion._id,
			publisherId,
			number: 0,
			title,
			preheader,
			artifactId,
			publishedBy: user._id,
			publishedAt: now,
			test: true
		});
		return await ctx.db.insert('inboxDeliveries', {
			subscriberId: user._id,
			publisherId,
			promotionId: promotion._id,
			revisionId,
			receivedAt: now,
			title,
			preheader,
			publisherName: publisher.name,
			searchText: `${title} ${publisher.name}`,
			read: false,
			favorite: false,
			archived: false,
			hidden: false,
			test: true
		});
	}
});

/**
 * Try again, for a failed campaign: resumes its fan-out where it stopped, with the same frozen
 * revision. Followers who already have it are not sent it again.
 */
export const retry = mutation({
	args: { campaignId: v.id('campaigns') },
	returns: v.null(),
	handler: async (ctx, { campaignId }) => {
		const campaign = await ctx.db.get(campaignId);
		if (campaign === null) throw new ConvexError({ code: 'NOT_FOUND' });
		await requirePublisherMember(ctx, campaign.publisherId);
		if (campaign.status !== 'failed') throw new ConvexError({ code: 'NOT_FAILED' });
		const publisher = (await ctx.db.get(campaign.publisherId))!;
		if (publisher.status !== 'approved') throw new ConvexError({ code: 'PUBLISHER_INACTIVE' });
		const job = (await ctx.db
			.query('deliveryJobs')
			.withIndex('by_campaign', (q) => q.eq('campaignId', campaignId))
			.unique())!;
		await ctx.db.patch(campaignId, { status: 'publishing' });
		await ctx.db.patch(job._id, { status: 'running', attempts: 0, updatedAt: Date.now() });
		await ctx.scheduler.runAfter(0, internal.fanout.run, { jobId: job._id });
		return null;
	}
});

const campaignRow = v.object({
	_id: v.id('campaigns'),
	status: campaignStatus,
	audience: v.number(),
	delivered: v.number(),
	revisionNumber: v.number(),
	/** The draft has changed since this campaign's revision was taken from it. */
	draftChanged: v.boolean(),
	startedAt: v.number(),
	finishedAt: v.optional(v.number())
});

async function rowOf(ctx: QueryCtx, campaign: Doc<'campaigns'>, draft: Doc<'templates'>) {
	const revision = (await ctx.db.get(campaign.revisionId))!;
	return {
		_id: campaign._id,
		status: campaign.status,
		audience: campaign.audience,
		delivered: campaign.delivered,
		revisionNumber: revision.number,
		draftChanged: campaign.draftVersion !== draft.version,
		startedAt: campaign.startedAt,
		finishedAt: campaign.finishedAt
	};
}

/**
 * What the editor's Publish panel needs for a draft: whether it can be published, the
 * followers it would reach, the subject and preheader to start from, and its latest campaign.
 */
export const forDraft = query({
	args: { templateId: v.id('templates') },
	returns: v.union(
		v.null(),
		v.object({
			publisher: v.string(),
			followers: v.number(),
			subject: v.string(),
			preheader: v.string(),
			latest: v.union(campaignRow, v.null())
		})
	),
	handler: async (ctx, { templateId }) => {
		const template = await ctx.db.get(templateId);
		if (template === null) throw new ConvexError({ code: 'NOT_FOUND' });
		await requirePublisherMember(ctx, template.publisherId);
		// A gallery template is a starting point, not something to publish.
		if (template.promotionId === undefined) return null;
		const promotion = await ctx.db.get(template.promotionId);
		if (promotion === null) return null;
		const revision = promotion.currentRevisionId
			? await ctx.db.get(promotion.currentRevisionId)
			: null;
		const latest = (await campaignsOf(ctx, promotion._id))[0];
		const publisher = (await ctx.db.get(template.publisherId))!;
		return {
			publisher: publisher.name,
			followers: await followerCount(ctx, template.publisherId),
			subject: revision?.title ?? promotion.title,
			preheader: revision?.preheader ?? '',
			latest: latest ? await rowOf(ctx, latest, template) : null
		};
	}
});
