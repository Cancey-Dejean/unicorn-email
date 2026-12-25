import { ConvexError, v, type Infer } from 'convex/values';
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
import type { Check } from './lib/checks';
import { requirePublisherMember } from './lib/auth';
import { minimumCohort } from './lib/analytics';
import { followerCount } from './lib/followers';
import { audienceOf, topicsOf } from './lib/topicCounts';
import { openTest, settleTest } from './lib/subjectTests';
import { eachOf, minimumEach, sameSubject, testHours, testShares } from './lib/subjects';
import { monthOf } from './lib/plans';
import { checkSend, sendLimit } from './lib/planUsage';
import { publisherCount } from './lib/topics';
import { issueTitle } from './lib/series';
import { callOff, nextTurn, seriesOfNext } from './lib/seriesIssues';
import { spendRate } from './lib/rateLimits';
import { applyUpdate, updatable } from './lib/updates';
import { maxPreheaderLength, maxSubjectLength } from './lib/templateLimits';
import { isEnabled } from './featureFlags';
import { compileHtml } from './lib/interactive/publishChecks';
import { publishRevision, storeArtifact, storeInteractiveArtifact } from './promotions';
import { campaignStatus, interactiveDraft, planLimit, promotionVisibility } from './schema';
import { change, inboxChanged } from './lib/inboxCounts';

// Publishing (issue 48). Publish runs the prepublish checks and the Tailwind compile on the
// server, from the stored draft, then freezes an immutable revision and artifact and starts the
// fan-out. Only a promotion's own draft can be published, by a member of its publisher, at the
// version the designer saw. Numbers shown to the publisher are totals; nobody is named.

/** Longest idempotency key; clients send a UUID. */
const maxKeyLength = 64;

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
/** Publishes and schedules per publisher in any 24 hours (issue 51). */
export const publishLimit = 10;
/** Test sends per member in any hour. */
export const testLimit = 20;
/** How far ahead Later may be, and how soon. */
export const maxScheduleAhead = 365 * day;
export const minScheduleAhead = minute;

type Ctx = QueryCtx | MutationCtx;

/** A second subject to try on `share` percent of the followers for `hours` (issue 79). */
const subjectTest = v.object({ subject: v.string(), share: v.number(), hours: v.number() });

/** Whether an update is showing, or held for review. */
const updateOutcome = v.union(v.literal('updated'), v.literal('review'));

/** Active followers of a publisher, right now. */
export { followerCount };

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
 * Refuses with `CHECKS_FAILED` when a prepublish check blocks. With `topics`, only followers who
 * chose one of them, or who get everything, are sent it: see `checkTopics`. With `test`, part of
 * them get one of two subjects first: see `checkTest`. Refuses with `PLAN_LIMIT` when the
 * publisher's plan has no room for it (issue 78): see `checkSend`. Repeating a request with the same
 * `idempotencyKey` returns the campaign it made.
 */
export const publish = action({
	args: {
		templateId: v.id('templates'),
		version: v.number(),
		subject: v.string(),
		preheader: v.string(),
		idempotencyKey: v.string(),
		/** Later: when it should start going out. Omitted for Now. */
		scheduledFor: v.optional(v.number()),
		/** Who can read it. Omitted leaves the promotion's current choice. */
		visibility: v.optional(promotionVisibility),
		/** The topics it is about (issue 79). Omitted for everyone. */
		topics: v.optional(v.array(v.id('topics'))),
		test: v.optional(subjectTest)
	},
	returns: v.id('campaigns'),
	handler: async (ctx, args): Promise<Id<'campaigns'>> => {
		const draft = await ctx.runQuery(internal.campaigns.draftToPublish, {
			templateId: args.templateId,
			idempotencyKey: args.idempotencyKey
		});
		if (draft.campaignId !== null) return draft.campaignId;
		const { css, warnings } = await checkedCss(ctx, args.templateId, args.version, draft);
		return await ctx.runMutation(internal.campaigns.start, { ...args, css, warnings });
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
		publisherId: v.id('publishers'),
		html: v.string(),
		css: v.string(),
		interactive: v.optional(interactiveDraft),
		version: v.number()
	}),
	handler: async (ctx, { templateId, idempotencyKey }) => {
		const template = await ctx.db.get(templateId);
		if (template === null) throw new ConvexError({ code: 'NOT_FOUND' });
		await requirePublisherMember(ctx, template.publisherId);
		const existing =
			idempotencyKey === undefined ? null : await byKey(ctx, template.publisherId, idempotencyKey);
		if (existing === null) await refuseUnavailable(ctx, template);
		return {
			campaignId: existing?._id ?? null,
			publisherId: template.publisherId,
			html: template.html,
			css: template.css,
			interactive: template.interactive,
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
	draft: {
		publisherId: Id<'publishers'>;
		html: string;
		css: string;
		interactive?: Doc<'templates'>['interactive'];
		version: number;
	}
): Promise<{ css: string; warnings: string[] }> {
	if (draft.version !== version) throw new ConvexError({ code: 'CHANGED' });
	const checks = await checkTemplate(ctx, templateId);
	assertPublishable(checks);
	// An interactive draft's CSS serves both its versions, so it compiles over both.
	const compiled = await ctx.runAction(internal.tailwind.compileForPublish, {
		publisherId: draft.publisherId,
		html: compileHtml(draft.html, draft.interactive),
		css: draft.css
	});
	if (!compiled.ok) throw new ConvexError({ code: 'CHECKS_FAILED', blocking: ['Tailwind'] });
	return { css: compiled.css, warnings: warningsOf(checks) };
}

/** Each warning as one line for the moderation queue: its title, or for size, how large. */
function warningsOf(checks: Check[]) {
	return checks
		.filter((check) => check.level === 'warning')
		.map((check) => (check.id === 'size' ? `Large: ${check.detail.split(',')[0]}` : check.title));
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
		const { css } = await checkedCss(ctx, args.templateId, args.version, draft);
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
	await refuseUnavailable(ctx, template);
	return { promotion, publisher };
}

/**
 * Refuses an interactive draft with `NOT_AVAILABLE` while the `interactivePromotions` flag is
 * off (issue 77), as saving one is: the feature stays dark on the server as in the studio.
 */
async function refuseUnavailable(ctx: Ctx, template: Doc<'templates'>) {
	if (template.interactive !== undefined && !(await isEnabled(ctx, 'interactivePromotions'))) {
		throw new ConvexError({ code: 'NOT_AVAILABLE' });
	}
}

/**
 * Freezes the draft's artifacts: the static one, and for an interactive draft (ADR-004, issue 77)
 * its interactive one too, whose static version is then the static artifact. Both share the CSS
 * as compiled for publishing. The checks have passed, so neither is refused here.
 */
async function storeDraft(
	ctx: MutationCtx,
	template: Doc<'templates'>,
	css: string
): Promise<{
	artifactId: Id<'renderArtifacts'>;
	interactiveArtifactId?: Id<'renderArtifacts'>;
}> {
	const { publisherId, interactive } = template;
	if (interactive === undefined) {
		return { artifactId: await storeArtifact(ctx, { publisherId, html: template.html, css }) };
	}
	return {
		artifactId: await storeArtifact(ctx, { publisherId, html: interactive.fallbackHtml, css }),
		interactiveArtifactId: await storeInteractiveArtifact(ctx, {
			publisherId,
			html: template.html,
			css,
			manifest: interactive.manifest
		})
	};
}

/** A campaign in one of these is under way; the promotion can't be published again meanwhile. */
const active = new Set<Doc<'campaigns'>['status']>(['review', 'scheduled', 'publishing', 'paused']);

/** Refuses with `ALREADY_PUBLISHING` while a send, or an update held for review, is under way. */
function refuseUnderWay(campaigns: Doc<'campaigns'>[]) {
	if (campaigns.some((c) => c.pendingUpdate) || (campaigns[0] && active.has(campaigns[0].status))) {
		throw new ConvexError({ code: 'ALREADY_PUBLISHING' });
	}
}

function checkSchedule(scheduledFor: number, now: number) {
	if (scheduledFor < now + minScheduleAhead || scheduledFor > now + maxScheduleAhead) {
		throw new ConvexError({ code: 'INVALID', field: 'scheduledFor' });
	}
}

/**
 * The topics a send is about, once each, and how many followers it is for. Refuses with `INVALID`
 * for no topics, `TOPICS_CHANGED` when the publisher no longer lists one, and `GROUP_TOO_SMALL`
 * when it would reach fewer than `minimumCohort`, so nobody can be singled out. A send to
 * everyone, without topics, is never too small.
 */
async function checkTopics(
	ctx: MutationCtx,
	publisherId: Id<'publishers'>,
	topics: Id<'topics'>[] | undefined
) {
	if (topics === undefined) return { audience: await audienceOf(ctx, publisherId, undefined) };
	if (topics.length === 0) throw new ConvexError({ code: 'INVALID', field: 'topics' });
	const listed = new Set((await topicsOf(ctx, publisherId)).map((t) => t._id));
	if (topics.some((id) => !listed.has(id))) throw new ConvexError({ code: 'TOPICS_CHANGED' });
	const audience = await audienceOf(ctx, publisherId, topics);
	if (audience < minimumCohort) throw new ConvexError({ code: 'GROUP_TOO_SMALL' });
	return { audience, topics: [...new Set(topics)] };
}

/**
 * The second subject of a test, checked as the first is. Refuses with `INVALID` when it's the same
 * subject or the settings aren't ones the panel offers, and `TEST_TOO_SMALL` when fewer than
 * `minimumEach` would get each, since chance would then decide.
 */
function checkTest(
	test: { subject: string; share: number; hours: number },
	first: { title: string; preheader: string },
	audience: number
) {
	const { title } = checkSubject(test.subject, first.preheader);
	if (sameSubject(title, first.title)) throw new ConvexError({ code: 'INVALID', field: 'test' });
	const { share, hours } = test;
	if (
		share < testShares.min ||
		share > testShares.max ||
		share % testShares.step !== 0 ||
		!testHours.some((h) => h === hours)
	) {
		throw new ConvexError({ code: 'INVALID', field: 'test' });
	}
	if (eachOf(audience, share) < minimumEach) throw new ConvexError({ code: 'TEST_TOO_SMALL' });
	return { title, share, hours };
}

/**
 * Refuses with `RATE_LIMITED` once the publisher has published or scheduled its limit
 * (`publishLimit` unless the publisher has its own) in the last 24 hours, saying when the
 * oldest of those drops out of the window.
 */
async function checkPublishRate(ctx: MutationCtx, publisher: Doc<'publishers'>, now: number) {
	const limit = publisher.publishLimit ?? publishLimit;
	const recent = await ctx.db
		.query('campaigns')
		.withIndex('by_publisher', (q) =>
			q.eq('publisherId', publisher._id).gt('_creationTime', now - day)
		)
		.take(limit);
	if (recent.length >= limit) {
		throw new ConvexError({
			code: 'RATE_LIMITED',
			limit,
			retryAt: recent[0]._creationTime + day
		});
	}
}

/** Like `checkPublishRate`, for one member's test sends in the last hour. */
async function checkTestRate(ctx: MutationCtx, userId: Id<'users'>, now: number) {
	const recent = (
		await ctx.db
			.query('inboxDeliveries')
			.withIndex('by_subscriber_received', (q) =>
				q.eq('subscriberId', userId).gt('receivedAt', now - hour)
			)
			.collect()
	).filter((d) => d.test);
	if (recent.length >= testLimit) {
		throw new ConvexError({
			code: 'RATE_LIMITED',
			limit: testLimit,
			retryAt: recent[0].receivedAt + hour
		});
	}
}

/**
 * Holds a series' next issue to its date (issue 79): approving it is publishing it for exactly
 * then. Refuses with `SERIES_DATE` for any other time, or with too little left before it, and
 * `SERIES_PAUSED` while the series is. Any other promotion goes when its publisher likes.
 */
async function checkSeries(
	ctx: MutationCtx,
	promotion: Doc<'promotions'>,
	scheduledFor: number | undefined,
	now: number
) {
	const series = await seriesOfNext(ctx, promotion);
	if (series === null) return;
	if (series.paused) throw new ConvexError({ code: 'SERIES_PAUSED' });
	const { at } = nextTurn(series);
	if (scheduledFor !== at || at < now + minScheduleAhead) {
		throw new ConvexError({ code: 'SERIES_DATE' });
	}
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
		scheduledFor: v.optional(v.number()),
		visibility: v.optional(promotionVisibility),
		topics: v.optional(v.array(v.id('topics'))),
		test: v.optional(subjectTest),
		css: v.string(),
		/** The checks' warnings, for the moderation queue. */
		warnings: v.optional(v.array(v.string()))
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

		const { promotion, publisher } = await promotionToSend(ctx, template, args.version);
		refuseUnderWay(await campaignsOf(ctx, promotion._id));
		const { title, preheader } = checkSubject(args.subject, args.preheader);
		const now = Date.now();
		const scheduledFor = args.scheduledFor;
		await checkSeries(ctx, promotion, scheduledFor, now);
		if (scheduledFor !== undefined) checkSchedule(scheduledFor, now);
		const { audience, topics } = await checkTopics(ctx, publisherId, args.topics);
		const test = args.test && checkTest(args.test, { title, preheader }, audience);
		await checkPublishRate(ctx, publisher, now);
		await checkSend(ctx, publisher, scheduledFor ?? now);
		// A publisher who isn't verified yet has every send held until an admin approves it
		// (issue 64): nothing is scheduled or delivered, and it doesn't become current.
		const held = publisher.verifiedAt === undefined;

		const { artifactId, interactiveArtifactId } = await storeDraft(ctx, template, args.css);
		const frozen = {
			promotionId: promotion._id,
			artifactId,
			interactiveArtifactId,
			preheader,
			publishedBy: user._id
		};
		// The same promotion under the second subject. It becomes current only if it's chosen.
		const other =
			test && (await publishRevision(ctx, { ...frozen, title: test.title, current: false }));
		const revisionId = await publishRevision(ctx, {
			...frozen,
			title,
			// A scheduled or held send becomes the promotion's current revision when it starts.
			current: scheduledFor === undefined && !held
		});
		if (
			args.visibility !== undefined &&
			args.visibility !== (promotion.visibility ?? 'subscribers')
		) {
			await ctx.db.patch(promotion._id, { visibility: args.visibility });
		}
		const campaignId = await ctx.db.insert('campaigns', {
			publisherId,
			promotionId: promotion._id,
			revisionId,
			createdBy: user._id,
			status: held ? 'review' : scheduledFor === undefined ? 'publishing' : 'scheduled',
			idempotencyKey: key,
			draftVersion: template.version,
			// Counted again when a scheduled send starts.
			audience,
			...(topics ? { topics } : {}),
			...(test && other
				? {
						subjectTest: {
							revisionIds: [revisionId, other],
							share: test.share,
							hours: test.hours,
							delivered: [0, 0]
						}
					}
				: {}),
			delivered: 0,
			startedAt: scheduledFor ?? now,
			scheduledFor,
			...(held ? { held: true as const } : {}),
			...(args.warnings?.length ? { warnings: args.warnings, flagged: true as const } : {})
		});
		const jobId = await ctx.db.insert('deliveryJobs', {
			campaignId,
			status: scheduledFor === undefined && !held ? 'running' : 'waiting',
			cursor: null,
			batches: 0,
			attempts: 0,
			updatedAt: now
		});
		if (held) {
			// `admin.approveSend` starts it, now or at `scheduledFor`.
		} else if (scheduledFor === undefined) {
			await ctx.scheduler.runAfter(0, internal.fanout.run, { jobId });
		} else {
			const scheduledStart = await ctx.scheduler.runAt(scheduledFor, internal.fanout.begin, {
				campaignId
			});
			await ctx.db.patch(campaignId, { scheduledStart });
		}
		return campaignId;
	}
});

/**
 * Updates the promotion's latest send with its draft, without sending it again (design 37): what
 * followers already have changes, nobody is notified, and what they had read stays read. It goes
 * through the same checks as `publish`, but isn't a send, so it uses none of the plan's or the
 * day's. The subject and preheader stay as sent. A publisher who isn't verified yet has it held
 * until an admin approves it, and followers keep the version they have. Refuses with
 * `NOT_PUBLISHED` when nothing is out. Repeating it for the same `version` changes nothing.
 */
export const update = action({
	args: { templateId: v.id('templates'), version: v.number() },
	returns: updateOutcome,
	handler: async (ctx, args): Promise<Infer<typeof updateOutcome>> => {
		const draft = await ctx.runQuery(internal.campaigns.draftToPublish, {
			templateId: args.templateId
		});
		const { css, warnings } = await checkedCss(ctx, args.templateId, args.version, draft);
		return await ctx.runMutation(internal.campaigns.applyDraft, { ...args, css, warnings });
	}
});

/** Freezes the draft as the promotion's next revision and shows it, or holds it for review. */
export const applyDraft = internalMutation({
	args: {
		templateId: v.id('templates'),
		version: v.number(),
		css: v.string(),
		warnings: v.array(v.string())
	},
	returns: updateOutcome,
	handler: async (ctx, { templateId, version, css, warnings }) => {
		const template = await ctx.db.get(templateId);
		if (template === null) throw new ConvexError({ code: 'NOT_FOUND' });
		const { user } = await requirePublisherMember(ctx, template.publisherId);
		const { promotion, publisher } = await promotionToSend(ctx, template, version);
		const campaigns = await campaignsOf(ctx, promotion._id);
		const campaign = updatable(campaigns);
		if (campaign?.pendingUpdate?.draftVersion === version) return 'review';
		refuseUnderWay(campaigns);
		if (campaign === null) throw new ConvexError({ code: 'NOT_PUBLISHED' });
		if (campaign.draftVersion === version) return 'updated';
		await spendRate(ctx, 'updatePromotion', publisher._id);

		const held = publisher.verifiedAt === undefined;
		const sent = (await ctx.db.get(campaign.revisionId))!;
		const revisionId = await publishRevision(ctx, {
			promotionId: promotion._id,
			...(await storeDraft(ctx, template, css)),
			title: sent.title,
			preheader: sent.preheader,
			publishedBy: user._id,
			current: !held
		});
		if (held) {
			await ctx.db.patch(campaign._id, {
				pendingUpdate: { revisionId, draftVersion: version, at: Date.now(), warnings },
				updateRejected: undefined
			});
			return 'review';
		}
		await applyUpdate(ctx, campaign, { revisionId, draftVersion: version, warnings });
		return 'updated';
	}
});

/** Take it back: an update waiting for review is dropped. Followers keep the version they have. */
export const withdrawUpdate = mutation({
	args: { campaignId: v.id('campaigns') },
	returns: v.null(),
	handler: async (ctx, { campaignId }) => {
		const campaign = await getCampaign(ctx, campaignId);
		await requirePublisherMember(ctx, campaign.publisherId);
		if (!campaign.pendingUpdate) {
			throw new ConvexError({ code: 'WRONG_STATUS', status: campaign.status });
		}
		await ctx.db.patch(campaignId, { pendingUpdate: undefined });
		return null;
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
		const now = Date.now();
		await checkTestRate(ctx, user._id, now);

		const { artifactId, interactiveArtifactId } = await storeDraft(ctx, template, args.css);
		const revisionId = await ctx.db.insert('publicationRevisions', {
			promotionId: promotion._id,
			publisherId,
			number: 0,
			title,
			preheader,
			artifactId,
			...(interactiveArtifactId ? { interactiveArtifactId } : {}),
			publishedBy: user._id,
			publishedAt: now,
			test: true
		});
		const deliveryId = await ctx.db.insert('inboxDeliveries', {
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
		await inboxChanged(
			ctx,
			user._id,
			change(null, { read: false, favorite: false, archived: false, hidden: false })
		);
		return deliveryId;
	}
});

/** The campaign. Throws `NOT_FOUND` otherwise; callers then check membership. */
async function getCampaign(ctx: MutationCtx, campaignId: Id<'campaigns'>) {
	const campaign = await ctx.db.get(campaignId);
	if (campaign === null) throw new ConvexError({ code: 'NOT_FOUND' });
	return campaign;
}

async function jobOf(ctx: MutationCtx, campaignId: Id<'campaigns'>) {
	return (await ctx.db
		.query('deliveryJobs')
		.withIndex('by_campaign', (q) => q.eq('campaignId', campaignId))
		.unique())!;
}

/** Refuses with `WRONG_STATUS` unless the campaign is in one of `statuses`. */
function expectStatus(campaign: Doc<'campaigns'>, ...statuses: Doc<'campaigns'>['status'][]) {
	if (!statuses.includes(campaign.status)) {
		throw new ConvexError({ code: 'WRONG_STATUS', status: campaign.status });
	}
}

async function requireApproved(ctx: MutationCtx, publisherId: Id<'publishers'>) {
	const publisher = (await ctx.db.get(publisherId))!;
	if (publisher.status !== 'approved') throw new ConvexError({ code: 'PUBLISHER_INACTIVE' });
}

/** Refuses a send that would go on while its promotion is taken down (issue 54). */
async function requireNotTakenDown(ctx: MutationCtx, promotionId: Id<'promotions'>) {
	const promotion = await ctx.db.get(promotionId);
	if (promotion?.status !== 'active') throw new ConvexError({ code: 'PROMOTION_REMOVED' });
}

/**
 * Sets the fan-out going again from where it stopped. A subject test waiting for opens (issue 79)
 * waits on, or, if its time ran out meanwhile, ends now.
 */
async function resumeFanOut(ctx: MutationCtx, campaign: Doc<'campaigns'>) {
	const test = openTest(campaign);
	if (test?.endsAt !== undefined) {
		if (test.endsAt <= Date.now()) return await settleTest(ctx, campaign, test);
		const waiting = await jobOf(ctx, campaign._id);
		await ctx.db.patch(campaign._id, { status: 'publishing' });
		await ctx.db.patch(waiting._id, { status: 'waiting', updatedAt: Date.now() });
		return;
	}
	const job = await jobOf(ctx, campaign._id);
	await ctx.db.patch(campaign._id, { status: 'publishing' });
	await ctx.db.patch(job._id, { status: 'running', attempts: 0, updatedAt: Date.now() });
	await ctx.scheduler.runAfter(0, internal.fanout.run, { jobId: job._id });
}

/**
 * Try again, for a failed campaign: resumes its fan-out where it stopped, with the same frozen
 * revision. Followers who already have it are not sent it again.
 */
export const retry = mutation({
	args: { campaignId: v.id('campaigns') },
	returns: v.null(),
	handler: async (ctx, { campaignId }) => {
		const campaign = await getCampaign(ctx, campaignId);
		await requirePublisherMember(ctx, campaign.publisherId);
		expectStatus(campaign, 'failed');
		await requireApproved(ctx, campaign.publisherId);
		await requireNotTakenDown(ctx, campaign.promotionId);
		await resumeFanOut(ctx, campaign);
		return null;
	}
});

/**
 * Send this one now: ends a subject test early (issue 79) with the publisher's own choice, 0 for A
 * or 1 for B, once the test's copies are out.
 */
export const sendSubject = mutation({
	args: { campaignId: v.id('campaigns'), subject: v.union(v.literal(0), v.literal(1)) },
	returns: v.null(),
	handler: async (ctx, { campaignId, subject }) => {
		const campaign = await getCampaign(ctx, campaignId);
		await requirePublisherMember(ctx, campaign.publisherId);
		expectStatus(campaign, 'publishing');
		const test = openTest(campaign);
		if (test?.endsAt === undefined) {
			throw new ConvexError({ code: 'WRONG_STATUS', status: campaign.status });
		}
		await requireApproved(ctx, campaign.publisherId);
		await requireNotTakenDown(ctx, campaign.promotionId);
		await settleTest(ctx, campaign, test, subject);
		return null;
	}
});

/** Pause: the batch under way finishes, and no more follow until Resume. */
export const pause = mutation({
	args: { campaignId: v.id('campaigns') },
	returns: v.null(),
	handler: async (ctx, { campaignId }) => {
		const campaign = await getCampaign(ctx, campaignId);
		await requirePublisherMember(ctx, campaign.publisherId);
		expectStatus(campaign, 'publishing');
		await ctx.db.patch(campaignId, { status: 'paused' });
		const job = await jobOf(ctx, campaignId);
		await ctx.db.patch(job._id, { status: 'paused', updatedAt: Date.now() });
		return null;
	}
});

/** Resume a paused campaign where it stopped. */
export const resume = mutation({
	args: { campaignId: v.id('campaigns') },
	returns: v.null(),
	handler: async (ctx, { campaignId }) => {
		const campaign = await getCampaign(ctx, campaignId);
		await requirePublisherMember(ctx, campaign.publisherId);
		expectStatus(campaign, 'paused');
		await requireApproved(ctx, campaign.publisherId);
		await requireNotTakenDown(ctx, campaign.promotionId);
		await resumeFanOut(ctx, campaign);
		return null;
	}
});

/**
 * Cancel schedule, Stop for good for a paused campaign, or withdraw a send waiting for review.
 * Nothing more goes out; followers who already have it keep it.
 */
export const cancel = mutation({
	args: { campaignId: v.id('campaigns') },
	returns: v.null(),
	handler: async (ctx, { campaignId }) => {
		const campaign = await getCampaign(ctx, campaignId);
		await requirePublisherMember(ctx, campaign.publisherId);
		expectStatus(campaign, 'review', 'scheduled', 'paused');
		await callOff(ctx, campaign);
		return null;
	}
});

/**
 * Reschedule: a new time for a scheduled campaign, or now when `scheduledFor` is omitted. Refused
 * with `SERIES_DATE` for a series' next issue, which goes out on its date (issue 79), and with
 * `PLAN_LIMIT` for a month whose sends are used up (issue 78).
 */
export const reschedule = mutation({
	args: { campaignId: v.id('campaigns'), scheduledFor: v.optional(v.number()) },
	returns: v.null(),
	handler: async (ctx, { campaignId, scheduledFor }) => {
		const campaign = await getCampaign(ctx, campaignId);
		await requirePublisherMember(ctx, campaign.publisherId);
		expectStatus(campaign, 'scheduled');
		const promotion = await ctx.db.get(campaign.promotionId);
		if (promotion && (await seriesOfNext(ctx, promotion))) {
			throw new ConvexError({ code: 'SERIES_DATE' });
		}
		const now = Date.now();
		if (scheduledFor !== undefined) checkSchedule(scheduledFor, now);
		// Within its month it takes no other send of the plan's.
		if (monthOf(scheduledFor ?? now) !== monthOf(campaign.startedAt)) {
			const publisher = (await ctx.db.get(campaign.publisherId))!;
			await checkSend(ctx, publisher, scheduledFor ?? now);
		}
		if (campaign.scheduledStart) await ctx.scheduler.cancel(campaign.scheduledStart);
		const at = scheduledFor ?? now;
		const scheduledStart = await ctx.scheduler.runAt(at, internal.fanout.begin, { campaignId });
		await ctx.db.patch(campaignId, { scheduledFor: at, startedAt: at, scheduledStart });
		return null;
	}
});

const campaignRow = v.object({
	_id: v.id('campaigns'),
	status: campaignStatus,
	/** Both rounded for a send about some topics: see `publisherCount`. */
	audience: v.number(),
	delivered: v.number(),
	/** The names of the topics it is about (issue 79); absent for everyone. */
	topics: v.optional(v.array(v.string())),
	/** It tries two subjects first (issue 79), and no subject has been chosen for the rest. */
	test: v.optional(
		v.object({
			share: v.number(),
			hours: v.number(),
			/** When one is chosen; absent until the test's copies are out. */
			endsAt: v.optional(v.number())
		})
	),
	revisionNumber: v.number(),
	/** The draft has changed since this campaign's revision was taken from it. */
	draftChanged: v.boolean(),
	startedAt: v.number(),
	scheduledFor: v.optional(v.number()),
	finishedAt: v.optional(v.number()),
	/** Why an admin rejected it, for a rejected send: the reason, never the note. */
	rejectedReason: v.optional(v.string()),
	/** When what followers have was last updated without sending it again (design 37). */
	updatedAt: v.optional(v.number()),
	/** An update is waiting for review; followers have the version before it. */
	updateHeld: v.boolean(),
	/** Why an admin rejected the last update: the reason, never the note. */
	updateRejected: v.optional(v.string())
});

async function rowOf(ctx: QueryCtx, campaign: Doc<'campaigns'>, draft: Doc<'templates'>) {
	const revision = (await ctx.db.get(campaign.revisionId))!;
	const test = openTest(campaign);
	return {
		_id: campaign._id,
		status: campaign.status,
		audience: publisherCount(campaign, campaign.audience),
		delivered: publisherCount(campaign, campaign.delivered),
		topics:
			campaign.topics &&
			(await Promise.all(campaign.topics.map(async (id) => (await ctx.db.get(id))!.name))),
		test: test && { share: test.share, hours: test.hours, endsAt: test.endsAt },
		revisionNumber: revision.number,
		draftChanged: campaign.draftVersion !== draft.version,
		startedAt: campaign.startedAt,
		scheduledFor: campaign.scheduledFor,
		finishedAt: campaign.finishedAt,
		rejectedReason: campaign.rejectedReason,
		updatedAt: campaign.update?.at,
		updateHeld: campaign.pendingUpdate !== undefined,
		updateRejected: campaign.updateRejected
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
			/** The promotion's current choice, which the panel starts from. */
			visibility: promotionVisibility,
			/** For the link to its report. */
			promotionId: v.id('promotions'),
			latest: v.union(campaignRow, v.null()),
			/** The send an update would change (design 37), once one is out. */
			sent: v.union(campaignRow, v.null()),
			/** The series it is the next issue of (issue 79), and the date it can be approved for. */
			series: v.optional(
				v.object({
					_id: v.id('series'),
					name: v.string(),
					at: v.number(),
					timeZone: v.string(),
					paused: v.boolean(),
					/** It is the series' first, so it wasn't copied from one before. */
					first: v.boolean()
				})
			),
			/** Why the plan has no room for it now, or on its series' date (issue 78). */
			planLimit: v.optional(planLimit)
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
		const campaigns = await campaignsOf(ctx, promotion._id);
		const latest = campaigns[0];
		const sent = updatable(campaigns);
		// The last subject and preheader sent or scheduled, to start from.
		const revisionId = latest?.revisionId ?? promotion.currentRevisionId;
		const revision = revisionId ? await ctx.db.get(revisionId) : null;
		const publisher = (await ctx.db.get(template.publisherId))!;
		const series = await seriesOfNext(ctx, promotion);
		// Named by its series, which only the team sees, it has no subject to suggest yet.
		const named = !series || promotion.title !== issueTitle(series.name, promotion.issue ?? 0);
		return {
			publisher: publisher.name,
			followers: await followerCount(ctx, template.publisherId),
			subject: revision?.title ?? (named ? promotion.title : ''),
			preheader: revision?.preheader ?? '',
			visibility: promotion.visibility ?? 'subscribers',
			promotionId: promotion._id,
			latest: latest ? await rowOf(ctx, latest, template) : null,
			sent: sent && (await rowOf(ctx, sent, template)),
			series: series
				? {
						_id: series._id,
						name: series.name,
						at: nextTurn(series).at,
						timeZone: series.timeZone,
						paused: series.paused ?? false,
						first: promotion.issue === 1
					}
				: undefined,
			planLimit:
				(await sendLimit(ctx, publisher, series ? nextTurn(series).at : Date.now())) ?? undefined
		};
	}
});
