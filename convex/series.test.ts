// Series (issue 79): a draft is made before each date, and goes out on it only once approved.
import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { maxSeries } from './lib/series';
import schema from './schema';
import { modules } from './test.setup';

const day = 24 * 60 * 60_000;
/** Monday, October 12, 2026. */
const today = Date.UTC(2026, 9, 12, 12);
const thursday = Date.UTC(2026, 9, 15, 9);

beforeEach(() => {
	vi.useFakeTimers();
	vi.setSystemTime(today);
});
afterEach(() => {
	vi.useRealTimers();
});

const weekly = {
	name: 'From the bench',
	rhythm: 'week' as const,
	first: '2026-10-15',
	time: '09:00',
	timeZone: 'UTC',
	lead: 1
};

async function seed({ followers = 12, verified = true } = {}) {
	const t = convexTest(schema, modules);
	const as = (clerkId: string) =>
		t.withIdentity({
			issuer: 'clerk',
			subject: clerkId,
			tokenIdentifier: `clerk|${clerkId}`,
			sid: `sess_${clerkId}`
		});
	const user = (clerkId: string) => ({ tokenIdentifier: `clerk|${clerkId}`, clerkId });
	const publisherId = await t.run(async (ctx) => {
		const designerId = await ctx.db.insert('users', {
			...user('designer'),
			email: 'designer@example.com',
			name: 'Dee'
		});
		const ownerId = await ctx.db.insert('users', {
			...user('owner'),
			email: 'owner@example.com',
			name: 'Owen'
		});
		await ctx.db.insert('users', user('stranger'));
		const id = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Test publisher.',
			createdBy: ownerId,
			...(verified ? { verifiedAt: 0 } : {})
		});
		await ctx.db.insert('publisherMemberships', {
			publisherId: id,
			userId: designerId,
			role: 'designer'
		});
		await ctx.db.insert('publisherMemberships', {
			publisherId: id,
			userId: ownerId,
			role: 'owner'
		});
		for (let i = 0; i < followers; i++) {
			await ctx.db.insert('subscriptions', {
				subscriberId: await ctx.db.insert('users', user(`follower-${i}`)),
				publisherId: id,
				consentedAt: 0,
				source: 'brands'
			});
		}
		return id;
	});
	const designer = as('designer');
	const create = (changes: Partial<typeof weekly> & { startFrom?: Id<'templates'> } = {}) =>
		designer.mutation(api.series.create, { publisherId, ...weekly, ...changes });
	const list = () => designer.query(api.series.list, { publisherId });
	/** The only series there is. */
	const row = async () => (await list())[0];
	/** Goes to `at`, running whatever was scheduled for before then. */
	const goTo = async (at: number) => {
		// Bounded: a job that never runs fails the test rather than hanging it.
		for (let i = 0; i < 100; i++) {
			const next = (await t.run((ctx) => ctx.db.system.query('_scheduled_functions').collect()))
				.filter((job) => job.state.kind === 'pending' && job.scheduledTime <= at)
				.map((job) => job.scheduledTime)
				.sort((a, b) => a - b)[0];
			if (next === undefined) break;
			vi.advanceTimersByTime(Math.max(0, next - Date.now()));
			await t.finishInProgressScheduledFunctions();
		}
		vi.advanceTimersByTime(at - Date.now());
	};
	const nextDraft = async () => (await row()).next!.templateId;
	const write = async (templateId: Id<'templates'>, html: string) => {
		const { version } = (await t.run((ctx) => ctx.db.get(templateId)))!;
		await designer.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: version,
			html,
			css: 'h1{color:brown}'
		});
	};
	/** Approves the next issue, for its own date unless another is given. */
	const approve = async (subject = 'The Fenwick chair', scheduledFor?: number) => {
		const templateId = await nextDraft();
		const info = (await designer.query(api.campaigns.forDraft, { templateId }))!;
		return await designer.action(api.campaigns.publish, {
			templateId,
			version: (await t.run((ctx) => ctx.db.get(templateId)))!.version,
			subject,
			preheader: '',
			idempotencyKey: crypto.randomUUID(),
			scheduledFor: scheduledFor ?? info.series!.at
		});
	};
	const received = () =>
		t.run(async (ctx) => (await ctx.db.query('inboxDeliveries').collect()).length);
	const promotions = () => t.run((ctx) => ctx.db.query('promotions').collect());
	return {
		t,
		as,
		publisherId,
		designer,
		create,
		list,
		row,
		goTo,
		nextDraft,
		write,
		approve,
		received,
		promotions
	};
}

const refusal = async (promise: Promise<unknown>) => {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	return error instanceof ConvexError ? (error.data as { code: string; field?: string }) : error;
};

describe('making a series', () => {
	test('its first draft is made the day chosen before the first date', async () => {
		const { create, row, goTo, designer, nextDraft } = await seed();
		await create();
		expect(await row()).toMatchObject({
			name: 'From the bench',
			day: '2026-10-15',
			draftDay: '2026-10-14',
			after: ['2026-10-22', '2026-10-29', '2026-11-05'],
			paused: false,
			next: null,
			tells: 'you'
		});
		await goTo(thursday - day - 1);
		expect((await row()).next).toBeNull();
		await goTo(thursday - day);
		expect((await row()).next).toMatchObject({
			title: 'From the bench, issue 1',
			state: 'waiting'
		});
		// The series' name is only for the team, so it isn't offered as the subject.
		const info = await designer.query(api.campaigns.forDraft, { templateId: await nextDraft() });
		expect(info).toMatchObject({
			subject: '',
			series: { name: 'From the bench', at: thursday, paused: false, first: true }
		});
	});

	test('a first date closer than that has its draft at once, from the template chosen', async () => {
		const { t, create, designer, publisherId, nextDraft } = await seed();
		const startFrom = await designer.mutation(api.templates.create, {
			publisherId,
			name: 'Letter'
		});
		await designer.mutation(api.templates.autosave, {
			templateId: startFrom,
			expectedVersion: 1,
			html: '<h1>Letter</h1>',
			css: ''
		});
		await create({ lead: 5, startFrom });
		const templateId = await nextDraft();
		expect(await t.run((ctx) => ctx.db.get(templateId))).toMatchObject({
			html: '<h1>Letter</h1>',
			startedFrom: startFrom
		});
	});

	test('what it asks for is checked', async () => {
		const { t, create, publisherId } = await seed();
		const refused = async (changes: Parameters<typeof create>[0]) =>
			(await refusal(create(changes))) as { code: string; field?: string };
		expect(await refused({ name: '  ' })).toMatchObject({ code: 'INVALID', field: 'name' });
		expect(await refused({ first: '2026-02-30' })).toMatchObject({ field: 'first' });
		expect(await refused({ first: '2026-10-12' })).toMatchObject({ field: 'first' });
		expect(await refused({ first: '2027-12-01' })).toMatchObject({ field: 'first' });
		expect(await refused({ time: '9am' })).toMatchObject({ field: 'time' });
		expect(await refused({ timeZone: 'Mars/Base' })).toMatchObject({ field: 'timeZone' });
		expect(await refused({ lead: 9 })).toMatchObject({ field: 'lead' });
		await create();
		expect(await refused({ name: 'from the BENCH' })).toMatchObject({ code: 'NAME_TAKEN' });
		for (let i = 1; i < maxSeries; i++) await create({ name: `Series ${i}` });
		expect(await refused({ name: 'One more' })).toMatchObject({ code: 'TOO_MANY' });
		await t.run((ctx) => ctx.db.patch(publisherId, { status: 'suspended' }));
		expect(await refused({ name: 'Another' })).toMatchObject({ code: 'PUBLISHER_INACTIVE' });
	});

	test('only the publisher’s own team can see or change it', async () => {
		const { as, create, publisherId } = await seed();
		const seriesId = await create();
		const stranger = as('stranger');
		const forbidden = { code: 'FORBIDDEN' };
		expect(await refusal(stranger.query(api.series.list, { publisherId }))).toEqual(forbidden);
		expect(await refusal(stranger.query(api.series.earlier, { seriesId }))).toEqual(forbidden);
		expect(await refusal(stranger.mutation(api.series.create, { publisherId, ...weekly }))).toEqual(
			forbidden
		);
		for (const change of [api.series.pause, api.series.resume, api.series.remove]) {
			expect(await refusal(stranger.mutation(change, { seriesId }))).toEqual(forbidden);
		}
	});
});

describe('approving an issue', () => {
	test('it goes out on its date, and the next draft is copied from it', async () => {
		const { t, designer, create, row, goTo, nextDraft, write, approve, received } = await seed();
		const seriesId = await create({ lead: 3 });
		await write(await nextDraft(), '<h1>Oak</h1>');
		await approve();
		expect((await row()).next).toMatchObject({
			title: 'The Fenwick chair',
			state: 'approved',
			audience: 12
		});
		await goTo(thursday - 1);
		expect(await received()).toBe(0);
		await goTo(thursday + 60_000);
		expect(await received()).toBe(12);
		expect(await row()).toMatchObject({ day: '2026-10-22', next: null });
		expect((await row()).missedDay).toBeUndefined();
		expect(await designer.query(api.series.earlier, { seriesId })).toMatchObject([
			{ title: 'The Fenwick chair', status: 'published', delivered: 12, opened: null }
		]);

		await goTo(thursday + 4 * day);
		expect((await row()).next).toMatchObject({
			title: 'From the bench, issue 2',
			state: 'waiting'
		});
		const templateId = await nextDraft();
		expect((await t.run((ctx) => ctx.db.get(templateId)))!.html).toBe('<h1>Oak</h1>');
		// Nobody approves it, so it isn't sent.
		await goTo(thursday + 8 * day);
		expect(await received()).toBe(12);
	});

	test('without a yes nothing is sent, and the same draft waits for the next date', async () => {
		const { create, row, goTo, nextDraft, approve, received, promotions } = await seed();
		await create({ lead: 3 });
		const templateId = await nextDraft();
		await goTo(thursday);
		expect(await received()).toBe(0);
		expect(await row()).toMatchObject({
			day: '2026-10-22',
			missedDay: '2026-10-15',
			next: { templateId, state: 'waiting' }
		});
		await approve();
		await goTo(thursday + 7 * day + 60_000);
		expect(await received()).toBe(12);
		expect(await row()).toMatchObject({ day: '2026-10-29' });
		expect((await row()).missedDay).toBeUndefined();
		expect(await promotions()).toHaveLength(1);
	});

	test('changing it takes the approval back; saving it unchanged doesn’t', async () => {
		const { t, designer, create, row, goTo, nextDraft, write, approve, received } = await seed();
		await create({ lead: 3 });
		const templateId = await nextDraft();
		await write(templateId, '<h1>Oak</h1>');
		await approve();
		await write(templateId, '<h1>Oak</h1>');
		expect((await row()).next!.state).toBe('approved');
		await write(templateId, '<h1>Ash</h1>');
		expect((await row()).next!.state).toBe('waiting');
		await goTo(thursday + 60_000);
		expect(await received()).toBe(0);
		// An ordinary scheduled send is still what was scheduled, whatever its draft becomes.
		const other = await designer.mutation(api.templates.start, {
			publisherId: (await t.run((ctx) => ctx.db.get(templateId)))!.publisherId,
			title: 'One-off',
			from: { kind: 'blank' }
		});
		await write(other.templateId, '<h1>One</h1>');
		await designer.action(api.campaigns.publish, {
			templateId: other.templateId,
			version: 2,
			subject: 'One-off',
			preheader: '',
			idempotencyKey: 'one-off',
			scheduledFor: Date.now() + day
		});
		await write(other.templateId, '<h1>Two</h1>');
		const info = await designer.query(api.campaigns.forDraft, { templateId: other.templateId });
		expect(info!.latest!.status).toBe('scheduled');
		expect(info!.series).toBeUndefined();
	});

	test('it can be taken back, and only ever goes out on its own date', async () => {
		const { designer, create, row, goTo, approve, received } = await seed();
		await create({ lead: 3 });
		expect(await refusal(approve('Early', thursday - day))).toMatchObject({ code: 'SERIES_DATE' });
		const campaignId = await approve();
		expect(
			await refusal(designer.mutation(api.campaigns.reschedule, { campaignId }))
		).toMatchObject({ code: 'SERIES_DATE' });
		await designer.mutation(api.campaigns.cancel, { campaignId });
		expect((await row()).next!.state).toBe('waiting');
		await goTo(thursday - 30_000);
		expect(await refusal(approve())).toMatchObject({ code: 'SERIES_DATE' });
		await goTo(thursday + 60_000);
		expect(await received()).toBe(0);
	});

	test('a brand not yet verified has it reviewed, and one refused needs approving again', async () => {
		const { t, designer, create, row, goTo, approve, received } = await seed({ verified: false });
		const seriesId = await create({ lead: 3 });
		const campaignId = await approve();
		expect((await row()).next!.state).toBe('review');
		// Refused before its date, it is still the next issue.
		await t.run((ctx) => ctx.db.patch(campaignId, { status: 'rejected' }));
		expect((await row()).next!.state).toBe('rejected');
		await approve('Again');
		// Its date comes while it waits: the series moves on, and it goes out once let through.
		await goTo(thursday + 60_000);
		expect(await received()).toBe(0);
		expect(await row()).toMatchObject({ day: '2026-10-22' });
		expect((await row()).missedDay).toBeUndefined();
		expect(await designer.query(api.series.earlier, { seriesId })).toMatchObject([
			{ title: 'Again', status: 'review' }
		]);
		// Pausing stops that one too.
		await designer.mutation(api.series.pause, { seriesId });
		expect(await designer.query(api.series.earlier, { seriesId })).toMatchObject([
			{ status: 'canceled' }
		]);
	});
});

describe('pausing and removing', () => {
	test('nothing is made or sent until it resumes, from the first date still ahead', async () => {
		const { designer, create, row, goTo, approve, received, promotions } = await seed();
		const seriesId = await create({ lead: 3 });
		await approve();
		await designer.mutation(api.series.pause, { seriesId });
		expect(await row()).toMatchObject({ paused: true, next: { state: 'waiting' } });
		expect(await refusal(approve())).toMatchObject({ code: 'SERIES_PAUSED' });
		await goTo(thursday + 16 * day);
		expect(await received()).toBe(0);
		await designer.mutation(api.series.resume, { seriesId });
		expect(await row()).toMatchObject({
			paused: false,
			day: '2026-11-05',
			next: { state: 'waiting' }
		});
		expect((await row()).missedDay).toBeUndefined();
		await approve();
		await goTo(thursday + 21 * day + 60_000);
		expect(await received()).toBe(12);
		expect(await promotions()).toHaveLength(1);
	});

	test('pausing and resuming before anything is due leaves one draft, on time', async () => {
		const { designer, create, row, goTo, promotions } = await seed();
		const seriesId = await create();
		for (let i = 0; i < 2; i++) {
			await designer.mutation(api.series.pause, { seriesId });
			await designer.mutation(api.series.resume, { seriesId });
		}
		await goTo(thursday - day);
		expect((await row()).next).not.toBeNull();
		expect(await promotions()).toHaveLength(1);
	});

	test('removing calls off what was approved and leaves the draft an ordinary one', async () => {
		const { designer, create, list, goTo, nextDraft, approve, received } = await seed();
		const seriesId = await create({ lead: 3 });
		const templateId = await nextDraft();
		await approve();
		await designer.mutation(api.series.remove, { seriesId });
		expect(await list()).toEqual([]);
		await goTo(thursday + 8 * day);
		expect(await received()).toBe(0);
		const info = await designer.query(api.campaigns.forDraft, { templateId });
		expect(info).toMatchObject({ latest: { status: 'canceled' } });
		expect(info!.series).toBeUndefined();
	});
});

describe('the email that a draft is ready', () => {
	test('goes to whoever made the series, then to the owner, and only while it’s next', async () => {
		const { t, as, designer, create, nextDraft, publisherId } = await seed();
		const seriesId = await create({ lead: 3 });
		const templateId = await nextDraft();
		const email = () => t.query(internal.series.forEmail, { seriesId, templateId });
		expect(await email()).toEqual({
			to: 'designer@example.com',
			publisherName: 'Alder & Oak',
			seriesName: 'From the bench',
			at: thursday,
			timeZone: 'UTC'
		});
		expect((await as('owner').query(api.series.list, { publisherId }))[0].tells).toEqual({
			name: 'Dee'
		});
		await designer.mutation(api.series.pause, { seriesId });
		expect(await email()).toBeNull();
		await designer.mutation(api.series.resume, { seriesId });
		await t.run(async (ctx) => {
			const all = await ctx.db.query('publisherMemberships').collect();
			await ctx.db.delete(all.find((m) => m.role === 'designer')!._id);
		});
		expect(await email()).toMatchObject({ to: 'owner@example.com' });
	});
});
