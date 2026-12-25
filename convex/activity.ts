import { v, type Infer } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { query, type QueryCtx } from './_generated/server';
import { activityFilter, maxActivity } from './lib/activity';
import { canModerate, isManager, requirePublisherMember } from './lib/auth';
import { publisherCount } from './lib/topics';
import { dayOf } from './lib/reportRouting';
import { displayName } from './lib/userSearch';
import { auditAction, membershipRole, teamAction } from './schema';

// A publisher's history for its team: promotions drafted and sent, changes to the team, and what
// Unicorn Email decided. It's read from the records those already leave, so it goes back to the
// start and nothing is written for it.
//
// It shows a member nothing they can't see elsewhere in the studio: admins are never named and
// their notes never leave the server, followers are only counted, and invites are left out for
// anyone who can't send them. Cases are left out for designers, who don't see reports.

const action = v.union(
	teamAction,
	auditAction,
	v.literal('publisher.applied'),
	v.literal('promotion.drafted'),
	v.literal('promotion.updated'),
	v.literal('send.submitted'),
	v.literal('send.scheduled'),
	v.literal('send.published'),
	v.literal('send.canceled'),
	v.literal('appeal.sent'),
	/** Design 38: readers' reports, only for those who can answer them. */
	v.literal('case.opened'),
	v.literal('case.closed'),
	v.literal('case.escalated')
);

const line = v.object({
	/** Unique in the list. */
	key: v.string(),
	at: v.number(),
	group: v.union(v.literal('promotions'), v.literal('team'), v.literal('decisions')),
	action,
	/** Who did it, unless it was Unicorn Email, a series, or a send going out when it was due. */
	actor: v.optional(v.string()),
	/** Whether that was the caller. */
	you: v.boolean(),
	/** The promotion's title, or the member or address it's about. */
	target: v.optional(v.string()),
	/** The promotion, once it has a report to open. */
	reportId: v.optional(v.id('promotions')),
	role: v.optional(membershipRole),
	/** Followers it reached, rounded as elsewhere for a send by topic. */
	delivered: v.optional(v.number()),
	/** When a scheduled send is due. */
	due: v.optional(v.number()),
	/** Unicorn Email's reason, as the publisher was given it, or what was written about a case. */
	reason: v.optional(v.string())
});

/** A line before names and titles are read, which happens only for those shown. */
type Entry = Pick<
	Infer<typeof line>,
	'key' | 'at' | 'group' | 'action' | 'role' | 'delivered' | 'due' | 'reason'
> & {
	actorId?: Id<'users'>;
	promotionId?: Id<'promotions'>;
	userId?: Id<'users'>;
	email?: string;
	/** Went out by itself, when it was approved or due: nobody is named as sending it. */
	byItself?: boolean;
};

/** Admin records that only concern the moderation queue. */
const internalActions: Doc<'auditEvents'>['action'][] = ['promotion.kept', 'promotion.reopened'];
/** Team records of invites, which only those who can invite see. */
const inviteActions: Doc<'teamEvents'>['action'][] = ['invited', 'invite.withdrawn', 'declined'];

/** What a campaign shows: how it was sent off, that it went out or was called off, and an update. */
async function campaignEntries(ctx: QueryCtx, campaign: Doc<'campaigns'>): Promise<Entry[]> {
	const { _id, promotionId, createdBy: actorId, status, held, scheduledFor, update } = campaign;
	const about = { group: 'promotions' as const, promotionId, actorId };
	const entries: Entry[] = [];
	if (held) {
		entries.push({
			...about,
			key: `${_id}:submitted`,
			at: campaign._creationTime,
			action: 'send.submitted'
		});
	} else if (scheduledFor !== undefined) {
		entries.push({
			...about,
			key: `${_id}:scheduled`,
			at: campaign._creationTime,
			action: 'send.scheduled',
			due: scheduledFor
		});
	}
	const waiting = ['review', 'rejected', 'scheduled', 'canceled', 'failed'].includes(status);
	if (!waiting || campaign.delivered > 0) {
		entries.push({
			...about,
			key: `${_id}:published`,
			at: campaign.startedAt,
			action: 'send.published',
			delivered: publisherCount(campaign, campaign.delivered),
			byItself: held || scheduledFor !== undefined
		});
	}
	if (status === 'canceled' && campaign.finishedAt !== undefined) {
		// When is kept, but not who.
		entries.push({
			...about,
			actorId: undefined,
			key: `${_id}:canceled`,
			at: campaign.finishedAt,
			action: 'send.canceled'
		});
	}
	if (update) {
		entries.push({
			...about,
			// Whoever made the update, who may not be who sent the promotion.
			actorId: (await ctx.db.get(update.revisionId))?.publishedBy,
			key: `${_id}:updated`,
			at: update.at,
			action: 'promotion.updated'
		});
	}
	return entries;
}

async function promotionEntries(
	ctx: QueryCtx,
	publisherId: Id<'publishers'>,
	n: number,
	by?: Id<'users'>
): Promise<Entry[]> {
	const drafted = ctx.db
		.query('promotions')
		.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
		.order('desc');
	const promotions = await (
		by ? drafted.filter((q) => q.eq(q.field('createdBy'), by)) : drafted
	).take(n);
	// Every one: an old send may have been updated lately.
	const campaigns = await ctx.db
		.query('campaigns')
		.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
		.collect();
	return [
		...promotions.map((p) => ({
			key: p._id,
			at: p._creationTime,
			group: 'promotions' as const,
			action: 'promotion.drafted' as const,
			actorId: p.seriesId ? undefined : p.createdBy,
			promotionId: p._id
		})),
		...(await Promise.all(campaigns.map((c) => campaignEntries(ctx, c)))).flat()
	];
}

async function caseEntries(
	ctx: QueryCtx,
	publisherId: Id<'publishers'>,
	n: number
): Promise<Entry[]> {
	const cases = await ctx.db
		.query('reportCases')
		.withIndex('by_publisher_status', (q) => q.eq('publisherId', publisherId))
		.collect();
	return cases
		.sort((a, b) => b._creationTime - a._creationTime)
		.slice(0, n)
		.flatMap(({ _id, _creationTime, promotionId, closed, escalation }) => {
			const about = { group: 'promotions' as const, promotionId };
			return [
				{
					...about,
					key: `${_id}:opened`,
					// Only the day, as a brand isn't told when a report was made: its middle, or
					// before what was done about it.
					at: Math.min(
						dayOf(_creationTime) + 12 * 60 * 60_000,
						(closed?.at ?? Infinity) - 1,
						(escalation?.at ?? Infinity) - 1
					),
					action: 'case.opened' as const
				},
				...(closed
					? [
							{
								...about,
								key: `${_id}:closed`,
								at: closed.at,
								action: 'case.closed' as const,
								actorId: closed.by,
								reason: closed.reply
							}
						]
					: []),
				...(escalation
					? [
							{
								...about,
								key: `${_id}:escalated`,
								at: escalation.at,
								action: 'case.escalated' as const,
								actorId: escalation.by,
								reason: escalation.message
							}
						]
					: [])
			];
		});
}

async function teamEntries(
	ctx: QueryCtx,
	publisherId: Id<'publishers'>,
	n: number,
	invites: boolean
): Promise<Entry[]> {
	const events = await ctx.db
		.query('teamEvents')
		.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
		.order('desc')
		.filter((q) =>
			invites ? true : q.and(...inviteActions.map((a) => q.neq(q.field('action'), a)))
		)
		.take(n);
	return events.map(({ _id, _creationTime, action, actorId, userId, email, role }) => ({
		key: _id,
		at: _creationTime,
		group: 'team',
		action,
		actorId,
		role,
		// Someone who joins or declines is both who did it and who it's about.
		...(userId === actorId || action === 'declined' ? {} : { userId, email })
	}));
}

async function decisionEntries(
	ctx: QueryCtx,
	publisherId: Id<'publishers'>,
	n: number
): Promise<Entry[]> {
	const events = await ctx.db
		.query('auditEvents')
		.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
		.order('desc')
		.filter((q) => q.and(...internalActions.map((a) => q.neq(q.field('action'), a))))
		.take(n);
	const appeals = await ctx.db
		.query('appeals')
		.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
		.order('desc')
		.take(n);
	const publisher = (await ctx.db.get(publisherId))!;
	return [
		...events.map(({ _id, _creationTime, action, promotionId, reason }) => ({
			key: _id,
			at: _creationTime,
			group: 'decisions' as const,
			action,
			promotionId,
			reason
		})),
		...appeals.map((a) => ({
			key: a._id,
			at: a._creationTime,
			group: 'decisions' as const,
			action: 'appeal.sent' as const,
			actorId: a.appealedBy,
			promotionId: a.promotionId
		})),
		...(publisher.appliedBy
			? [
					{
						key: publisherId,
						at: publisher._creationTime,
						group: 'decisions' as const,
						action: 'publisher.applied' as const,
						actorId: publisher.appliedBy
					}
				]
			: [])
	];
}

/** The publisher's latest `limit` lines, newest first, and whether there are more. Members only. */
export const list = query({
	args: { publisherId: v.id('publishers'), show: activityFilter, limit: v.number() },
	returns: v.object({ lines: v.array(line), more: v.boolean() }),
	handler: async (ctx, { publisherId, show, ...args }) => {
		const { user, membership } = await requirePublisherMember(ctx, publisherId);
		const limit = Math.min(Math.max(1, Math.floor(args.limit)), maxActivity);
		const all = show === 'all' || show === 'yours';
		// One more than fits from each, to know whether there are more. Yours are picked out of the
		// newest `maxActivity` of the team's and decisions, which are few.
		const n = show === 'yours' ? maxActivity : limit + 1;
		const found = await Promise.all([
			all || show === 'promotions'
				? promotionEntries(ctx, publisherId, limit + 1, show === 'yours' ? user._id : undefined)
				: [],
			(all || show === 'promotions') && canModerate(membership.role)
				? caseEntries(ctx, publisherId, maxActivity)
				: [],
			all || show === 'team' ? teamEntries(ctx, publisherId, n, isManager(membership.role)) : [],
			all || show === 'decisions' ? decisionEntries(ctx, publisherId, n) : []
		]);
		const entries = found
			.flat()
			.filter((e) => show !== 'yours' || e.actorId === user._id)
			.sort((a, b) => b.at - a.at);

		const lines = await Promise.all(
			entries.slice(0, limit).map(async (entry) => {
				const { actorId, promotionId, userId, email, byItself, ...rest } = entry;
				const [actor, person, promotion] = await Promise.all([
					actorId && !byItself ? ctx.db.get(actorId) : null,
					userId ? ctx.db.get(userId) : null,
					promotionId ? ctx.db.get(promotionId) : null
				]);
				return {
					...rest,
					actor: actor ? displayName(actor) : undefined,
					you: actor?._id === user._id,
					target: promotion?.title ?? (person ? displayName(person) : email),
					reportId: rest.action === 'send.published' ? promotionId : undefined
				};
			})
		);
		return { lines, more: entries.length > limit && limit < maxActivity };
	}
});
