import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import {
	internalMutation,
	internalQuery,
	mutation,
	query,
	type MutationCtx,
	type QueryCtx
} from './_generated/server';
import { totalsOf } from './analytics';
import { maxScheduleAhead } from './campaigns';
import { requirePublisherMember } from './lib/auth';
import { isTimeZone } from './lib/notifications';
import { spendRate } from './lib/rateLimits';
import {
	isDay,
	isTime,
	issueTitle,
	leads,
	maxEarlier,
	maxSeries,
	maxSeriesName,
	turnOf
} from './lib/series';
import { callOff, isApproval, latestSend, nextTurn } from './lib/seriesIssues';
import { publisherCount } from './lib/topics';
import { campaignStatus, seriesRhythm } from './schema';
import { insertDraft } from './templates';

// Series (issue 79, design 35 option 2): a name and a rhythm. Some days before each date `wake`
// makes a draft, copied from the issue before, and someone on the team edits and approves it.
// Approving is `campaigns.publish` for that date, so an issue is an ordinary promotion with the
// same checks, limits, review, topics and report. Nothing goes out without that yes: an issue not
// approved by its date isn't sent, and its draft waits for the next one.
//
// Each series has one scheduled `wake`, for its next draft or date, whichever is first. Pausing
// calls that off, and any approval with it.

/** The series, if it exists. Throws `NOT_FOUND` otherwise; callers then check membership. */
async function getSeries(ctx: MutationCtx | QueryCtx, seriesId: Id<'series'>) {
	const series = await ctx.db.get(seriesId);
	if (series === null) throw new ConvexError({ code: 'NOT_FOUND' });
	return series;
}

/** The series' issues, newest first. */
const issuesOf = (ctx: MutationCtx | QueryCtx, seriesId: Id<'series'>) =>
	ctx.db
		.query('promotions')
		.withIndex('by_series', (q) => q.eq('seriesId', seriesId))
		.order('desc');

const draftOf = (ctx: MutationCtx | QueryCtx, promotionId: Id<'promotions'>) =>
	ctx.db
		.query('templates')
		.withIndex('by_promotion', (q) => q.eq('promotionId', promotionId))
		.first();

/** What the next draft is copied from: the issue before, else what the series started from. */
async function sourceOf(ctx: MutationCtx, series: Doc<'series'>) {
	for await (const issue of issuesOf(ctx, series._id)) {
		// One an admin took down isn't repeated.
		if (issue.status !== 'active') continue;
		const draft = await draftOf(ctx, issue._id);
		if (draft) return { source: draft, note: `Copied from “${issue.title}”` };
	}
	const template = series.startFrom ? await ctx.db.get(series.startFrom) : null;
	return template
		? { source: template, note: `Started from “${template.name}”`, startedFrom: template._id }
		: { source: { html: '', css: '' }, note: 'Started blank' };
}

/**
 * Brings a series up to `now`: past its date it moves to the next one, keeping a draft nobody
 * approved; once a draft is due it is made; and the next `wake` is set. Never called for a paused
 * series. `missed` is false when the dates passed while it was paused.
 */
async function keepUp(ctx: MutationCtx, series: Doc<'series'>, missed: boolean) {
	const now = Date.now();
	let { turn, nextId } = series;
	let due = turnOf(series, turn);
	let missedDay = series.missedDay;
	const next = nextId && (await ctx.db.get(nextId));
	// Taken down before it went out: the date gets a new draft.
	if (next && next.status !== 'active') nextId = undefined;
	if (due.at <= now) {
		const send = nextId ? await latestSend(ctx, nextId) : null;
		// Approved for this date: it has started, is about to, or waits for review.
		const gone = send !== null && send.status !== 'canceled' && send.status !== 'rejected';
		if (gone) nextId = undefined;
		missedDay = !gone && missed ? due.day : undefined;
		while (due.at <= now) due = turnOf(series, ++turn);
	}
	let { issues } = series;
	if (!nextId && due.draftAt <= now) {
		issues++;
		const { promotionId, templateId } = await insertDraft(ctx, {
			publisherId: series.publisherId,
			title: issueTitle(series.name, issues),
			...(await sourceOf(ctx, series)),
			userId: series.createdBy
		});
		await ctx.db.patch(promotionId, { seriesId: series._id, issue: issues });
		nextId = promotionId;
		await ctx.scheduler.runAfter(0, internal.seriesEmails.draftReady, {
			seriesId: series._id,
			templateId
		});
	}
	const wakeJob = await ctx.scheduler.runAt(nextId ? due.at : due.draftAt, internal.series.wake, {
		seriesId: series._id
	});
	await ctx.db.patch(series._id, { turn, nextId, issues, missedDay, wakeJob });
}

/** The series' next draft or date has come. One paused or removed meanwhile does nothing. */
export const wake = internalMutation({
	args: { seriesId: v.id('series') },
	returns: v.null(),
	handler: async (ctx, { seriesId }) => {
		const series = await ctx.db.get(seriesId);
		if (series === null || series.paused) return null;
		await keepUp(ctx, series, true);
		return null;
	}
});

/** Starts a series. Its first draft is made at once when the first date is that close. */
export const create = mutation({
	args: {
		publisherId: v.id('publishers'),
		name: v.string(),
		rhythm: seriesRhythm,
		first: v.string(),
		time: v.string(),
		timeZone: v.string(),
		lead: v.number(),
		/** One of the publisher's templates, for the first issue. Omitted for blank. */
		startFrom: v.optional(v.id('templates'))
	},
	returns: v.id('series'),
	handler: async (ctx, args) => {
		const { publisherId } = args;
		const { user } = await requirePublisherMember(ctx, publisherId);
		const publisher = (await ctx.db.get(publisherId))!;
		if (publisher.status !== 'approved') throw new ConvexError({ code: 'PUBLISHER_INACTIVE' });
		const name = args.name.trim();
		const invalid = (field: string) => new ConvexError({ code: 'INVALID', field });
		if (!name || name.length > maxSeriesName) throw invalid('name');
		if (!isDay(args.first)) throw invalid('first');
		if (!isTime(args.time)) throw invalid('time');
		if (!isTimeZone(args.timeZone)) throw invalid('timeZone');
		if (!leads.some((lead) => lead === args.lead)) throw invalid('lead');
		const now = Date.now();
		const { at } = turnOf(args, 0);
		if (at <= now || at > now + maxScheduleAhead) throw invalid('first');
		const template = args.startFrom && (await ctx.db.get(args.startFrom));
		if (
			args.startFrom &&
			(!template || template.publisherId !== publisherId || template.promotionId !== undefined)
		) {
			throw new ConvexError({ code: 'NOT_FOUND' });
		}
		const others = await ctx.db
			.query('series')
			.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
			.collect();
		if (others.length >= maxSeries) throw new ConvexError({ code: 'TOO_MANY', limit: maxSeries });
		if (others.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
			throw new ConvexError({ code: 'NAME_TAKEN' });
		}
		await spendRate(ctx, 'series', publisherId);
		const seriesId = await ctx.db.insert('series', {
			...args,
			name,
			turn: 0,
			issues: 0,
			createdBy: user._id
		});
		await keepUp(ctx, (await ctx.db.get(seriesId))!, false);
		return seriesId;
	}
});

/** Stops everything still to come: no more drafts, and whatever was approved but hasn't started. */
async function stop(ctx: MutationCtx, series: Doc<'series'>) {
	if (series.wakeJob && !series.paused) await ctx.scheduler.cancel(series.wakeJob);
	// An issue whose date passed while it waited for review is still to come too.
	for (const issue of await issuesOf(ctx, series._id).take(maxEarlier)) {
		const send = await latestSend(ctx, issue._id);
		if (send && isApproval(send)) await callOff(ctx, send);
	}
}

export const pause = mutation({
	args: { seriesId: v.id('series') },
	returns: v.null(),
	handler: async (ctx, { seriesId }) => {
		const series = await getSeries(ctx, seriesId);
		await requirePublisherMember(ctx, series.publisherId);
		if (series.paused) return null;
		await stop(ctx, series);
		await ctx.db.patch(seriesId, { paused: true, wakeJob: undefined, missedDay: undefined });
		return null;
	}
});

/** Goes on from the first date still ahead. A draft made before the pause waits for it. */
export const resume = mutation({
	args: { seriesId: v.id('series') },
	returns: v.null(),
	handler: async (ctx, { seriesId }) => {
		const series = await getSeries(ctx, seriesId);
		await requirePublisherMember(ctx, series.publisherId);
		if (!series.paused) return null;
		await ctx.db.patch(seriesId, { paused: undefined });
		await keepUp(ctx, series, false);
		return null;
	}
});

/** Ends a series. Its issues stay in Promotions, the unsent draft as an ordinary one. */
export const remove = mutation({
	args: { seriesId: v.id('series') },
	returns: v.null(),
	handler: async (ctx, { seriesId }) => {
		const series = await getSeries(ctx, seriesId);
		await requirePublisherMember(ctx, series.publisherId);
		await stop(ctx, series);
		await ctx.db.delete(seriesId);
		return null;
	}
});

/** Who is told when a draft is ready: whoever made the series, or the owner once they've left. */
async function tellOf(ctx: QueryCtx, series: Doc<'series'>) {
	const members = await ctx.db
		.query('publisherMemberships')
		.withIndex('by_publisher_user', (q) => q.eq('publisherId', series.publisherId))
		.collect();
	const member =
		members.find((m) => m.userId === series.createdBy) ?? members.find((m) => m.role === 'owner');
	return member ? await ctx.db.get(member.userId) : null;
}

/** The publisher's series, oldest first, each with its next issue. */
export const list = query({
	args: { publisherId: v.id('publishers') },
	returns: v.array(
		v.object({
			_id: v.id('series'),
			name: v.string(),
			rhythm: seriesRhythm,
			time: v.string(),
			timeZone: v.string(),
			lead: v.number(),
			paused: v.boolean(),
			/** The next date, and when its draft is made. */
			day: v.string(),
			draftDay: v.string(),
			/** The three dates after it. */
			after: v.array(v.string()),
			/** The date before went by without a yes, so nothing was sent. */
			missedDay: v.optional(v.string()),
			/** The next issue, once its draft is made. */
			next: v.union(
				v.null(),
				v.object({
					templateId: v.id('templates'),
					title: v.string(),
					/** `review`: approved by the team, and waiting for Unicorn Email's admins. */
					state: v.union(
						v.literal('waiting'),
						v.literal('approved'),
						v.literal('review'),
						v.literal('rejected')
					),
					/** Followers it is for, once approved; rounded when it's by topic. */
					audience: v.number(),
					byTopic: v.boolean()
				})
			),
			/** Who is emailed when a draft is ready: the caller, or a teammate by name. */
			tells: v.union(v.literal('you'), v.object({ name: v.optional(v.string()) }))
		})
	),
	handler: async (ctx, { publisherId }) => {
		const { user } = await requirePublisherMember(ctx, publisherId);
		const all = await ctx.db
			.query('series')
			.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
			.collect();
		return await Promise.all(
			all.map(async (series) => {
				const { day, draftDay } = nextTurn(series);
				const told = await tellOf(ctx, series);
				return {
					_id: series._id,
					name: series.name,
					rhythm: series.rhythm,
					time: series.time,
					timeZone: series.timeZone,
					lead: series.lead,
					paused: series.paused ?? false,
					day,
					draftDay,
					after: [1, 2, 3].map((n) => turnOf(series, series.turn + n).day),
					missedDay: series.missedDay,
					next: await nextRow(ctx, series),
					tells: told?._id === user._id ? ('you' as const) : { name: told?.name }
				};
			})
		);
	}
});

async function nextRow(ctx: QueryCtx, series: Doc<'series'>) {
	const promotion = series.nextId ? await ctx.db.get(series.nextId) : null;
	const draft = promotion?.status === 'active' ? await draftOf(ctx, promotion._id) : null;
	if (!promotion || !draft) return null;
	const send = await latestSend(ctx, promotion._id);
	const approval = send && isApproval(send) ? send : null;
	const revision = approval && (await ctx.db.get(approval.revisionId));
	return {
		templateId: draft._id,
		// Approved, it is known by what followers will see.
		title: revision?.title ?? promotion.title,
		state:
			send?.status === 'scheduled'
				? ('approved' as const)
				: send?.status === 'review' || send?.status === 'rejected'
					? send.status
					: ('waiting' as const),
		audience: approval ? publisherCount(approval, approval.audience) : 0,
		byTopic: approval?.topics !== undefined
	};
}

/** A series' issues whose date has come, newest first, with totals only: null under ten. */
export const earlier = query({
	args: { seriesId: v.id('series') },
	returns: v.array(
		v.object({
			promotionId: v.id('promotions'),
			title: v.string(),
			/** When it went out, or was to. */
			at: v.number(),
			status: campaignStatus,
			delivered: v.union(v.number(), v.null()),
			opened: v.union(v.number(), v.null())
		})
	),
	handler: async (ctx, { seriesId }) => {
		const series = await getSeries(ctx, seriesId);
		await requirePublisherMember(ctx, series.publisherId);
		const issues = (await issuesOf(ctx, seriesId).take(maxEarlier + 1)).filter(
			(issue) => issue._id !== series.nextId
		);
		const rows = await Promise.all(
			issues.slice(0, maxEarlier).map(async (issue) => {
				const send = await latestSend(ctx, issue._id);
				if (send === null) return null;
				const revision = await ctx.db.get(send.revisionId);
				const { delivered, opened } = await totalsOf(ctx, issue._id);
				return {
					promotionId: issue._id,
					title: revision?.title ?? issue.title,
					at: send.startedAt,
					status: send.status,
					delivered,
					opened
				};
			})
		);
		return rows.filter((row) => row !== null);
	}
});

/** What the "draft is ready" email says, or null once it's no longer the next issue. */
export const forEmail = internalQuery({
	args: { seriesId: v.id('series'), templateId: v.id('templates') },
	returns: v.union(
		v.null(),
		v.object({
			to: v.string(),
			publisherName: v.string(),
			seriesName: v.string(),
			at: v.number(),
			timeZone: v.string()
		})
	),
	handler: async (ctx, { seriesId, templateId }) => {
		const series = await ctx.db.get(seriesId);
		const template = await ctx.db.get(templateId);
		if (!series || series.paused || !series.nextId || template?.promotionId !== series.nextId) {
			return null;
		}
		const to = (await tellOf(ctx, series))?.email;
		const publisher = await ctx.db.get(series.publisherId);
		if (!to || publisher?.status !== 'approved') return null;
		return {
			to,
			publisherName: publisher.name,
			seriesName: series.name,
			at: nextTurn(series).at,
			timeZone: series.timeZone
		};
	}
});
