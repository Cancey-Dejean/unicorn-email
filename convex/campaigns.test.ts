import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { publishLimit, testLimit } from './campaigns';
import { batchSize, maxAttempts, stalledAfter } from './fanout';
import schema from './schema';
import { modules } from './test.setup';

beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});

/**
 * Alder & Oak with a designer and `followers` subscribers (one more who unfollowed), Birch Lane
 * with its own designer, and an Alder & Oak promotion whose draft holds a headline.
 */
async function seed({ followers = 2 } = {}) {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const designer = await user('designer');
		const otherDesigner = await user('other-designer');
		const publisher = (name: string, slug: string, createdBy: Id<'users'>) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Test publisher.',
				createdBy,
				// Verified, so sends go out without review; 'held for review' unsets it (issue 64).
				verifiedAt: 0
			});
		const alderOak = await publisher('Alder & Oak', 'alder-oak', designer);
		const birchLane = await publisher('Birch Lane', 'birch-lane', otherDesigner);
		await ctx.db.insert('publisherMemberships', {
			publisherId: alderOak,
			userId: designer,
			role: 'designer'
		});
		await ctx.db.insert('publisherMemberships', {
			publisherId: birchLane,
			userId: otherDesigner,
			role: 'designer'
		});

		const subscribers: Id<'users'>[] = [];
		for (let i = 0; i < followers; i++) {
			const subscriberId = await user(`subscriber-${i}`);
			subscribers.push(subscriberId);
			await ctx.db.insert('subscriptions', {
				subscriberId,
				publisherId: alderOak,
				consentedAt: 0,
				source: 'seed'
			});
		}
		const unfollowed = await user('unfollowed');
		await ctx.db.insert('subscriptions', {
			subscriberId: unfollowed,
			publisherId: alderOak,
			consentedAt: 0,
			source: 'seed',
			revokedAt: 1
		});
		return { alderOak, birchLane, subscribers, unfollowed };
	});
	// Everyone confirmed it's them just now (issue 65); only SuperAdmins' confirmations count.
	await t.run(async (ctx) => {
		for (const user of await ctx.db.query('users').collect()) {
			await ctx.db.insert('adminReverifications', {
				userId: user._id,
				sid: `sess_${user.clerkId}`,
				verifiedAt: Date.now()
			});
		}
	});
	const as = (clerkId: string) =>
		t.withIdentity({
			issuer: 'clerk',
			subject: clerkId,
			tokenIdentifier: `clerk|${clerkId}`,
			// Clerk's session ID, which reverification is recorded against (issue 65).
			sid: `sess_${clerkId}`
		});
	const designer = as('designer');

	const galleryId = await designer.mutation(api.templates.create, {
		publisherId: ids.alderOak,
		name: 'Seasonal'
	});
	await designer.mutation(api.templates.autosave, {
		templateId: galleryId,
		expectedVersion: 1,
		html: '<h1>Autumn</h1>',
		css: 'h1{color:brown}'
	});
	const { promotionId, templateId } = await designer.mutation(api.templates.startPromotion, {
		templateId: galleryId,
		title: 'Autumn table'
	});
	return { t, as, designer, galleryId, promotionId, templateId, ...ids };
}

type Fixture = Awaited<ReturnType<typeof seed>>;

const publishArgs = (templateId: Id<'templates'>, version = 1) => ({
	templateId,
	version,
	subject: '  The autumn table  ',
	preheader: 'Solid walnut, made to order',
	idempotencyKey: crypto.randomUUID()
});

/** Runs the fan-out to the end. */
const fanOut = (t: Fixture['t']) => t.finishAllScheduledFunctions(vi.runAllTimers);

/** The `code` of the error `promise` rejects with. */
async function errorCode(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string }>).data.code;
}

const counts = (t: Fixture['t']) =>
	t.run(async (ctx) => ({
		campaigns: (await ctx.db.query('campaigns').collect()).length,
		revisions: (await ctx.db.query('publicationRevisions').collect()).length,
		deliveries: (await ctx.db.query('inboxDeliveries').collect()).length
	}));

describe('publishing', () => {
	test('freezes the draft as a revision; later edits leave it as published', async () => {
		const { t, designer, templateId, promotionId } = await seed();
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		await fanOut(t);

		await designer.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 1,
			html: '<h1>Winter</h1>',
			css: ''
		});

		const published = await t.run(async (ctx) => {
			const campaign = (await ctx.db.get(campaignId))!;
			const revision = (await ctx.db.get(campaign.revisionId))!;
			const artifact = (await ctx.db.get(revision.artifactId))!;
			const promotion = (await ctx.db.get(promotionId))!;
			return { campaign, revision, artifact, promotion };
		});
		expect(published.revision).toMatchObject({
			number: 1,
			title: 'The autumn table',
			preheader: 'Solid walnut, made to order'
		});
		expect(published.artifact.html).toContain('Autumn');
		expect(published.artifact.html).not.toContain('Winter');
		expect(published.promotion.currentRevisionId).toBe(published.revision._id);
		expect(await designer.query(api.studio.published, { promotionId })).toMatchObject({
			title: 'The autumn table',
			html: expect.stringContaining('Autumn')
		});
	});

	test('the same idempotency key makes one campaign', async () => {
		const { t, designer, templateId } = await seed();
		const args = publishArgs(templateId);
		const first = await designer.action(api.campaigns.publish, args);
		const again = await designer.action(api.campaigns.publish, args);
		await fanOut(t);
		const after = await designer.action(api.campaigns.publish, args);

		expect(again).toBe(first);
		expect(after).toBe(first);
		expect(await counts(t)).toEqual({ campaigns: 1, revisions: 1, deliveries: 2 });
	});

	test('a draft changed since it was reviewed is not published', async () => {
		const { t, designer, templateId } = await seed();
		await designer.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 1,
			html: '<h1>Changed</h1>',
			css: ''
		});
		expect(await errorCode(designer.action(api.campaigns.publish, publishArgs(templateId)))).toBe(
			'CHANGED'
		);
		expect(await counts(t)).toEqual({ campaigns: 0, revisions: 0, deliveries: 0 });
	});

	test('a blocking prepublish check stops it', async () => {
		const { t, designer, templateId } = await seed();
		await designer.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 1,
			html: '<a href="http://example.com">Shop</a>',
			css: ''
		});
		expect(
			await errorCode(designer.action(api.campaigns.publish, publishArgs(templateId, 2)))
		).toBe('CHECKS_FAILED');
		expect(await counts(t)).toEqual({ campaigns: 0, revisions: 0, deliveries: 0 });
	});

	test('the subject is required', async () => {
		const { designer, templateId } = await seed();
		expect(
			await errorCode(
				designer.action(api.campaigns.publish, { ...publishArgs(templateId), subject: '  ' })
			)
		).toBe('INVALID');
	});

	test('only a member of the publisher may publish', async () => {
		const { t, as, templateId } = await seed();
		expect(
			await errorCode(as('other-designer').action(api.campaigns.publish, publishArgs(templateId)))
		).toBe('FORBIDDEN');
		expect(
			await errorCode(as('subscriber-0').action(api.campaigns.publish, publishArgs(templateId)))
		).toBe('FORBIDDEN');
		expect(await errorCode(t.action(api.campaigns.publish, publishArgs(templateId)))).toBe(
			'UNAUTHENTICATED'
		);
	});

	test('a gallery template is not published', async () => {
		const { designer, galleryId } = await seed();
		expect(await errorCode(designer.action(api.campaigns.publish, publishArgs(galleryId, 2)))).toBe(
			'NOT_A_PROMOTION'
		);
	});

	test('a suspended publisher cannot publish', async () => {
		const { t, designer, alderOak, templateId } = await seed();
		await t.run((ctx) => ctx.db.patch(alderOak, { status: 'suspended' }));
		expect(await errorCode(designer.action(api.campaigns.publish, publishArgs(templateId)))).toBe(
			'PUBLISHER_INACTIVE'
		);
	});

	test('one campaign at a time per promotion', async () => {
		const { t, designer, templateId } = await seed();
		await designer.action(api.campaigns.publish, publishArgs(templateId));
		expect(await errorCode(designer.action(api.campaigns.publish, publishArgs(templateId)))).toBe(
			'ALREADY_PUBLISHING'
		);
		await fanOut(t);
		// Once it has gone out, the draft can be published again, as revision 2.
		await designer.action(api.campaigns.publish, publishArgs(templateId));
		await fanOut(t);
		expect(await counts(t)).toEqual({ campaigns: 2, revisions: 2, deliveries: 4 });
	});
});

/** Runs what is scheduled now, without what that schedules in turn: one batch at a time. */
async function step(t: Fixture['t']) {
	vi.runOnlyPendingTimers();
	await t.finishInProgressScheduledFunctions();
}

/** The campaign, its job and its deliveries. */
const state = (t: Fixture['t'], campaignId: Id<'campaigns'>) =>
	t.run(async (ctx) => ({
		campaign: (await ctx.db.get(campaignId))!,
		job: (await ctx.db
			.query('deliveryJobs')
			.withIndex('by_campaign', (q) => q.eq('campaignId', campaignId))
			.unique())!,
		deliveries: await ctx.db
			.query('inboxDeliveries')
			.withIndex('by_campaign_subscriber', (q) => q.eq('campaignId', campaignId))
			.collect()
	}));

/** Each subscriber delivered to at most once. */
const recipients = (deliveries: { subscriberId: Id<'users'> }[]) => {
	const ids = deliveries.map((d) => d.subscriberId);
	expect(new Set(ids).size).toBe(ids.length);
	return new Set(ids);
};

/**
 * Makes every batch of the campaign fail, as a lost revision would, until the returned function
 * puts it back.
 */
async function breakCampaign(t: Fixture['t'], campaignId: Id<'campaigns'>) {
	const revisionId = await t.run(async (ctx) => {
		const campaign = (await ctx.db.get(campaignId))!;
		const gone = await ctx.db.insert('publicationRevisions', {
			...(await ctx.db.get(campaign.revisionId))!,
			_id: undefined,
			_creationTime: undefined
		} as never);
		await ctx.db.delete(gone);
		await ctx.db.patch(campaignId, { revisionId: gone });
		return campaign.revisionId;
	});
	return () => t.run((ctx) => ctx.db.patch(campaignId, { revisionId }));
}

describe('fan-out', () => {
	test(
		'every active follower gets one delivery, in batches; nobody else gets one',
		{ timeout: 30_000 },
		async () => {
			const followers = batchSize * 2 + 5;
			const { t, designer, templateId, subscribers, unfollowed } = await seed({ followers });
			const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
			await fanOut(t);

			const result = await state(t, campaignId);
			expect(result.campaign).toMatchObject({
				status: 'published',
				audience: followers,
				delivered: followers,
				finishedAt: expect.any(Number)
			});
			expect(result.job).toMatchObject({ status: 'done', batches: 3, attempts: 0 });
			expect(recipients(result.deliveries)).toEqual(new Set(subscribers));
			expect(result.deliveries.some((d) => d.subscriberId === unfollowed)).toBe(false);
			expect(result.deliveries[0]).toMatchObject({ title: 'The autumn table', read: false });
		}
	);

	test(
		'someone who unfollows mid fan-out gets nothing; earlier recipients keep theirs',
		{ timeout: 30_000 },
		async () => {
			const followers = batchSize * 2 + 5;
			const { t, designer, alderOak, templateId, subscribers } = await seed({ followers });
			const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
			await step(t);
			expect((await state(t, campaignId)).campaign.delivered).toBe(batchSize);

			// The first follower already has it; the last one's batch hasn't run yet.
			const [first, last] = [subscribers[0], subscribers.at(-1)!];
			await t.run(async (ctx) => {
				for (const subscriberId of [first, last]) {
					const row = (await ctx.db
						.query('subscriptions')
						.withIndex('by_subscriber_publisher', (q) =>
							q.eq('subscriberId', subscriberId).eq('publisherId', alderOak)
						)
						.unique())!;
					await ctx.db.patch(row._id, { revokedAt: Date.now() });
				}
			});
			await fanOut(t);

			const result = await state(t, campaignId);
			const got = recipients(result.deliveries);
			expect(got.has(first)).toBe(true);
			expect(got.has(last)).toBe(false);
			expect(got.size).toBe(followers - 1);
			expect(result.campaign).toMatchObject({ status: 'published', delivered: followers - 1 });
		}
	);

	test('running a job again from the start, or twice at once, delivers nothing twice', async () => {
		const followers = batchSize + 5;
		const { t, designer, templateId } = await seed({ followers });
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		const { job } = await state(t, campaignId);
		// Two more runs of the same job alongside the scheduled one.
		await Promise.all([
			t.action(internal.fanout.run, { jobId: job._id }),
			t.action(internal.fanout.run, { jobId: job._id })
		]);
		await fanOut(t);
		expect((await state(t, campaignId)).campaign.delivered).toBe(followers);

		// As if the job were retried from its first batch.
		await t.run(async (ctx) => {
			await ctx.db.patch(job._id, { status: 'running', cursor: null });
			await ctx.db.patch(campaignId, { status: 'publishing' });
		});
		await t.action(internal.fanout.run, { jobId: job._id });
		await fanOut(t);

		const result = await state(t, campaignId);
		expect(recipients(result.deliveries).size).toBe(followers);
		expect(result.campaign).toMatchObject({ status: 'published', delivered: followers });
	});

	test('a batch that keeps failing is retried with backoff, then the campaign fails', async () => {
		const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
		const followers = batchSize + 5;
		const { t, designer, templateId } = await seed({ followers });
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		await step(t);
		const fix = await breakCampaign(t, campaignId);

		// Each failed try waits longer before the next.
		const startedAt = Date.now();
		await fanOut(t);
		const failed = await state(t, campaignId);
		expect(failed.campaign).toMatchObject({ status: 'failed', delivered: batchSize });
		expect(failed.job).toMatchObject({
			status: 'failed',
			attempts: maxAttempts,
			lastError: expect.stringContaining('NOT_FOUND')
		});
		expect(Date.now() - startedAt).toBeGreaterThanOrEqual(1000 + 2000 + 4000 + 8000);
		expect(errors).toHaveBeenCalledTimes(maxAttempts);

		// Try again resumes where it stopped; the first batch isn't sent again.
		await fix();
		expect(await designer.query(api.campaigns.forDraft, { templateId })).toMatchObject({
			latest: { status: 'failed', delivered: batchSize }
		});
		await designer.mutation(api.campaigns.retry, { campaignId });
		await fanOut(t);
		const resumed = await state(t, campaignId);
		expect(recipients(resumed.deliveries).size).toBe(followers);
		expect(resumed.campaign).toMatchObject({ status: 'published', delivered: followers });
		expect(resumed.job).toMatchObject({ status: 'done', attempts: 0 });
		errors.mockRestore();
	});

	test('a batch that fails once is retried and carries on', async () => {
		const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
		const { t, designer, templateId } = await seed({ followers: 3 });
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		const fix = await breakCampaign(t, campaignId);
		await step(t);
		expect((await state(t, campaignId)).job).toMatchObject({ status: 'running', attempts: 1 });
		await fix();
		await fanOut(t);
		expect((await state(t, campaignId)).campaign).toMatchObject({
			status: 'published',
			delivered: 3
		});
		errors.mockRestore();
	});

	test('Try again is only for a failed campaign of your own publisher', async () => {
		const { t, as, designer, templateId } = await seed();
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		expect(await errorCode(designer.mutation(api.campaigns.retry, { campaignId }))).toBe(
			'WRONG_STATUS'
		);
		await t.run((ctx) => ctx.db.patch(campaignId, { status: 'failed' }));
		expect(
			await errorCode(as('other-designer').mutation(api.campaigns.retry, { campaignId }))
		).toBe('FORBIDDEN');
	});

	test('the watchdog restarts a job whose chain of batches was lost', async () => {
		const { t, designer, templateId } = await seed({ followers: 3 });
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		// The scheduled first batch never runs, as if its action had died.
		await t.run(async (ctx) => {
			for (const fn of await ctx.db.system.query('_scheduled_functions').collect()) {
				await ctx.scheduler.cancel(fn._id);
			}
		});
		expect(await t.mutation(internal.fanout.resumeStalled, {})).toBe(0);
		// Later, with nothing run: only the clock moves.
		vi.setSystemTime(Date.now() + stalledAfter + 60_000);
		expect(await t.mutation(internal.fanout.resumeStalled, {})).toBe(1);
		await fanOut(t);
		expect((await state(t, campaignId)).campaign).toMatchObject({
			status: 'published',
			delivered: 3
		});
	});

	// convex-test's in-memory indexes make this quadratic: 2,000 takes seconds, 10,000 minutes.
	// The 10,000-follower load test needs a real deployment.
	test('2,000 followers, in 10 batches, each get one delivery', { timeout: 60_000 }, async () => {
		const followers = 2000;
		const { t, designer, templateId } = await seed({ followers });
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		await fanOut(t);
		const result = await state(t, campaignId);
		expect(recipients(result.deliveries).size).toBe(followers);
		expect(result.campaign).toMatchObject({ status: 'published', delivered: followers });
		expect(result.job.batches).toBe(followers / batchSize);
	});
});

const testArgs = (templateId: Id<'templates'>, version = 1) => {
	const { idempotencyKey: _, ...args } = publishArgs(templateId, version);
	return args;
};

const inboxOf = (who: ReturnType<Fixture['as']>) =>
	who.query(api.inbox.list, { folder: 'inbox', paginationOpts: { numItems: 50, cursor: null } });

describe('test send', () => {
	test('goes to the sender only, flagged, with no campaign and no published revision', async () => {
		const { t, as, designer, templateId, promotionId, subscribers } = await seed();
		const deliveryId = await designer.action(api.campaigns.sendTest, testArgs(templateId));
		await fanOut(t);

		const sent = await t.run(async (ctx) => {
			const delivery = (await ctx.db.get(deliveryId))!;
			return {
				delivery,
				revision: (await ctx.db.get(delivery.revisionId))!,
				promotion: (await ctx.db.get(promotionId))!,
				designer: (await ctx.db
					.query('users')
					.withIndex('by_clerk_id', (q) => q.eq('clerkId', 'designer'))
					.unique())!
			};
		});
		expect(sent.delivery).toMatchObject({
			subscriberId: sent.designer._id,
			test: true,
			title: 'The autumn table'
		});
		expect(sent.delivery.campaignId).toBeUndefined();
		expect(sent.revision).toMatchObject({ number: 0, test: true });
		expect(sent.promotion.currentRevisionId).toBeUndefined();
		expect(await counts(t)).toEqual({ campaigns: 0, revisions: 1, deliveries: 1 });
		expect((await inboxOf(designer)).page).toMatchObject([{ _id: deliveryId, test: true }]);
		for (const subscriber of subscribers.keys()) {
			expect((await inboxOf(as(`subscriber-${subscriber}`))).page).toEqual([]);
		}
		// The draft can still be published, as revision 1.
		await designer.action(api.campaigns.publish, publishArgs(templateId));
		expect((await t.run((ctx) => ctx.db.get(promotionId)))!.currentRevisionId).not.toBeUndefined();
		expect(
			await t.run(async (ctx) =>
				(await ctx.db.query('publicationRevisions').collect())
					.map((r) => r.number)
					.sort((a, b) => a - b)
			)
		).toEqual([0, 1]);
	});

	test('is in no campaign or studio count, even when the sender also follows', async () => {
		const { t, designer, alderOak, templateId } = await seed();
		await t.run(async (ctx) => {
			const me = (await ctx.db
				.query('users')
				.withIndex('by_clerk_id', (q) => q.eq('clerkId', 'designer'))
				.unique())!;
			await ctx.db.insert('subscriptions', {
				subscriberId: me._id,
				publisherId: alderOak,
				consentedAt: 0,
				source: 'seed'
			});
		});
		await designer.action(api.campaigns.sendTest, testArgs(templateId));
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		await fanOut(t);

		// Two followers and the sender: three real deliveries, and the sender's test besides.
		expect((await state(t, campaignId)).campaign).toMatchObject({ audience: 3, delivered: 3 });
		expect(
			(await designer.query(api.studio.promotions, { publisherId: alderOak }))[0]
		).toMatchObject({ delivered: 3 });
		expect(new Set((await inboxOf(designer)).page.map((row) => row.test))).toEqual(
			new Set([false, true])
		);
	});

	test('is refused as publishing is', async () => {
		const { t, as, designer, galleryId, templateId } = await seed();
		expect(
			await errorCode(as('other-designer').action(api.campaigns.sendTest, testArgs(templateId)))
		).toBe('FORBIDDEN');
		expect(
			await errorCode(as('subscriber-0').action(api.campaigns.sendTest, testArgs(templateId)))
		).toBe('FORBIDDEN');
		expect(await errorCode(designer.action(api.campaigns.sendTest, testArgs(galleryId, 2)))).toBe(
			'NOT_A_PROMOTION'
		);
		await designer.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 1,
			html: '<a href="http://example.com">Shop</a>',
			css: ''
		});
		expect(await errorCode(designer.action(api.campaigns.sendTest, testArgs(templateId)))).toBe(
			'CHANGED'
		);
		expect(await errorCode(designer.action(api.campaigns.sendTest, testArgs(templateId, 2)))).toBe(
			'CHECKS_FAILED'
		);
		expect(await counts(t)).toEqual({ campaigns: 0, revisions: 0, deliveries: 0 });
	});
});

describe('audience', () => {
	test('designers see totals only: nothing they can read names a subscriber', async () => {
		const { t, designer, alderOak, templateId, subscribers, unfollowed } = await seed({
			followers: 3
		});
		await designer.action(api.campaigns.sendTest, testArgs(templateId));
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		await fanOut(t);

		const seen = JSON.stringify([
			await designer.query(api.campaigns.forDraft, { templateId }),
			await designer.query(api.studio.promotions, { publisherId: alderOak }),
			await designer.query(api.studio.summary, { publisherId: alderOak })
		]);
		expect(await designer.query(api.campaigns.forDraft, { templateId })).toMatchObject({
			followers: 3,
			latest: { _id: campaignId, audience: 3, delivered: 3 }
		});
		for (const id of [...subscribers, unfollowed]) expect(seen).not.toContain(id);
		expect(seen).not.toContain('subscriber-');
	});
});

const hourMs = 3_600_000;

/** The promotion as the studio lists show it. */
const listed = async (fixture: Fixture) =>
	(await fixture.designer.query(api.studio.promotions, { publisherId: fixture.alderOak }))[0];

const setPublisher = (fixture: Fixture, status: 'approved' | 'suspended') =>
	fixture.t.run((ctx) => ctx.db.patch(fixture.alderOak, { status }));

describe('scheduling', () => {
	test('a scheduled send freezes now and goes out at its time, to whoever follows then', async () => {
		const fixture = await seed();
		const { t, designer, templateId, promotionId } = fixture;
		const at = Date.now() + hourMs;
		const campaignId = await designer.action(api.campaigns.publish, {
			...publishArgs(templateId),
			scheduledFor: at
		});

		const before = await state(t, campaignId);
		expect(before.campaign).toMatchObject({ status: 'scheduled', scheduledFor: at, audience: 2 });
		expect(before.job.status).toBe('waiting');
		expect(before.deliveries).toEqual([]);
		expect((await t.run((ctx) => ctx.db.get(promotionId)))!.currentRevisionId).toBeUndefined();
		expect(await listed(fixture)).toMatchObject({ status: 'scheduled', delivered: 0 });
		expect(await errorCode(designer.action(api.campaigns.publish, publishArgs(templateId)))).toBe(
			'ALREADY_PUBLISHING'
		);

		// Edits and new followers before it starts: the frozen copy goes, to everyone following then.
		await designer.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 1,
			html: '<h1>Winter</h1>',
			css: ''
		});
		await t.run(async (ctx) => {
			const late = await ctx.db.insert('users', { tokenIdentifier: 'clerk|late', clerkId: 'late' });
			await ctx.db.insert('subscriptions', {
				subscriberId: late,
				publisherId: fixture.alderOak,
				consentedAt: 0,
				source: 'seed'
			});
		});
		await fanOut(t);

		const after = await state(t, campaignId);
		expect(after.campaign).toMatchObject({ status: 'published', audience: 3, delivered: 3 });
		expect(after.campaign.startedAt).toBeGreaterThanOrEqual(at);
		expect((await t.run((ctx) => ctx.db.get(promotionId)))!.currentRevisionId).toBe(
			after.campaign.revisionId
		);
		expect(await designer.query(api.studio.published, { promotionId })).toMatchObject({
			html: expect.stringContaining('Autumn')
		});
	});

	test('reschedule moves it; reschedule without a time sends it now', async () => {
		const { t, designer, templateId } = await seed();
		const start = Date.now();
		const campaignId = await designer.action(api.campaigns.publish, {
			...publishArgs(templateId),
			scheduledFor: start + hourMs
		});
		await designer.mutation(api.campaigns.reschedule, {
			campaignId,
			scheduledFor: start + 3 * hourMs
		});
		// Past the first time: the old start was called off.
		vi.advanceTimersByTime(2 * hourMs);
		await t.finishInProgressScheduledFunctions();
		expect((await state(t, campaignId)).campaign).toMatchObject({
			status: 'scheduled',
			scheduledFor: start + 3 * hourMs
		});

		await designer.mutation(api.campaigns.reschedule, { campaignId });
		// Only what is due now: it has started, long before the time it had.
		vi.advanceTimersByTime(1);
		await t.finishInProgressScheduledFunctions();
		const started = (await state(t, campaignId)).campaign;
		expect(started.status).toBe('publishing');
		expect(started.startedAt).toBeLessThan(start + 3 * hourMs);
		await fanOut(t);
		expect((await state(t, campaignId)).campaign).toMatchObject({
			status: 'published',
			delivered: 2
		});
	});

	test('cancel schedule sends nothing and leaves the promotion as it was', async () => {
		const fixture = await seed();
		const { t, designer, templateId } = fixture;
		const campaignId = await designer.action(api.campaigns.publish, {
			...publishArgs(templateId),
			scheduledFor: Date.now() + hourMs
		});
		await designer.mutation(api.campaigns.cancel, { campaignId });
		await fanOut(t);

		const result = await state(t, campaignId);
		expect(result.campaign.status).toBe('canceled');
		expect(result.job.status).toBe('canceled');
		expect(result.deliveries).toEqual([]);
		expect(await listed(fixture)).toMatchObject({ status: 'draft', delivered: 0 });
		expect(await designer.query(api.campaigns.forDraft, { templateId })).toMatchObject({
			latest: { status: 'canceled', delivered: 0 }
		});
		// It can be published again.
		await designer.action(api.campaigns.publish, publishArgs(templateId));
		await fanOut(t);
		expect(await listed(fixture)).toMatchObject({ status: 'published', delivered: 2 });
	});

	test('a time in the past, or more than a year ahead, is refused', async () => {
		const { designer, templateId } = await seed();
		for (const scheduledFor of [Date.now() - 1, Date.now() + 400 * 24 * hourMs]) {
			expect(
				await errorCode(
					designer.action(api.campaigns.publish, { ...publishArgs(templateId), scheduledFor })
				)
			).toBe('INVALID');
		}
	});

	test("a suspended publisher's scheduled send doesn't go out", async () => {
		const fixture = await seed();
		const { t, designer, templateId } = fixture;
		const campaignId = await designer.action(api.campaigns.publish, {
			...publishArgs(templateId),
			scheduledFor: Date.now() + hourMs
		});
		await setPublisher(fixture, 'suspended');
		await fanOut(t);
		const result = await state(t, campaignId);
		expect(result.campaign.status).toBe('failed');
		expect(result.deliveries).toEqual([]);
		expect(await errorCode(designer.mutation(api.campaigns.retry, { campaignId }))).toBe(
			'PUBLISHER_INACTIVE'
		);
	});
});

describe('suspended by an admin', () => {
	/** Suspends Alder & Oak as a SuperAdmin, and returns that admin. */
	const suspend = async ({ t, as, alderOak }: Fixture) => {
		await t.run(async (ctx) => {
			const userId = await ctx.db.insert('users', {
				tokenIdentifier: 'clerk|admin',
				clerkId: 'admin'
			});
			await ctx.db.insert('platformRoles', { userId, role: 'superadmin' });
			await ctx.db.insert('adminReverifications', {
				userId: userId,
				sid: 'sess_admin',
				verifiedAt: Date.now()
			});
		});
		const admin = as('admin');
		await admin.mutation(api.admin.suspend, { publisherId: alderOak, reason: 'Impersonation' });
		return admin;
	};

	test('a scheduled send is cancelled at once, and stays cancelled after reinstating', async () => {
		const fixture = await seed();
		const { t, designer, templateId } = fixture;
		const campaignId = await designer.action(api.campaigns.publish, {
			...publishArgs(templateId),
			scheduledFor: Date.now() + hourMs
		});
		const admin = await suspend(fixture);
		expect((await state(t, campaignId)).campaign.status).toBe('canceled');

		await admin.mutation(api.admin.reinstate, { publisherId: fixture.alderOak });
		await fanOut(t);
		const result = await state(t, campaignId);
		expect(result.campaign.status).toBe('canceled');
		expect(result.job.status).toBe('canceled');
		expect(result.deliveries).toEqual([]);
	});

	test('a send going out pauses at once and resumes once reinstated', async () => {
		const fixture = await seed({ followers: batchSize + 5 });
		const { t, designer, templateId } = fixture;
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		await step(t);
		const admin = await suspend(fixture);
		const paused = await state(t, campaignId);
		expect(paused.campaign).toMatchObject({ status: 'paused', delivered: batchSize });
		expect(paused.job.status).toBe('paused');
		await fanOut(t);
		expect((await state(t, campaignId)).deliveries).toHaveLength(batchSize);

		await admin.mutation(api.admin.reinstate, { publisherId: fixture.alderOak });
		await designer.mutation(api.campaigns.resume, { campaignId });
		await fanOut(t);
		expect((await state(t, campaignId)).campaign).toMatchObject({
			status: 'published',
			delivered: batchSize + 5
		});
	});
});

describe('pause and stop', () => {
	test(
		'pausing stops the remaining batches; resume finishes without resending',
		{ timeout: 30_000 },
		async () => {
			const followers = batchSize * 2 + 5;
			const fixture = await seed({ followers });
			const { t, designer, templateId } = fixture;
			const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
			await step(t);
			await designer.mutation(api.campaigns.pause, { campaignId });
			await fanOut(t);

			const paused = await state(t, campaignId);
			expect(paused.campaign).toMatchObject({ status: 'paused', delivered: batchSize });
			expect(paused.job.status).toBe('paused');
			expect(await listed(fixture)).toMatchObject({ status: 'paused', delivered: batchSize });
			// The watchdog leaves a paused job alone.
			vi.setSystemTime(Date.now() + stalledAfter + 60_000);
			expect(await t.mutation(internal.fanout.resumeStalled, {})).toBe(0);

			await designer.mutation(api.campaigns.resume, { campaignId });
			await fanOut(t);
			const resumed = await state(t, campaignId);
			expect(recipients(resumed.deliveries).size).toBe(followers);
			expect(resumed.campaign).toMatchObject({ status: 'published', delivered: followers });
		}
	);

	test('stop for good keeps what was delivered and sends no more', async () => {
		const fixture = await seed({ followers: batchSize + 5 });
		const { t, designer, templateId } = fixture;
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		await step(t);
		await designer.mutation(api.campaigns.pause, { campaignId });
		await designer.mutation(api.campaigns.cancel, { campaignId });
		await fanOut(t);

		const result = await state(t, campaignId);
		expect(result.campaign).toMatchObject({ status: 'canceled', delivered: batchSize });
		expect(result.deliveries).toHaveLength(batchSize);
		expect(await listed(fixture)).toMatchObject({ status: 'published', delivered: batchSize });
		await designer.action(api.campaigns.publish, publishArgs(templateId));
	});

	test('a publisher suspended mid fan-out sends no more until reinstated', async () => {
		const fixture = await seed({ followers: batchSize + 5 });
		const { t, designer, templateId } = fixture;
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		await step(t);
		await setPublisher(fixture, 'suspended');
		await fanOut(t);
		expect((await state(t, campaignId)).campaign).toMatchObject({
			status: 'paused',
			delivered: batchSize
		});
		expect(await errorCode(designer.mutation(api.campaigns.resume, { campaignId }))).toBe(
			'PUBLISHER_INACTIVE'
		);

		await setPublisher(fixture, 'approved');
		await designer.mutation(api.campaigns.resume, { campaignId });
		await fanOut(t);
		expect((await state(t, campaignId)).campaign).toMatchObject({
			status: 'published',
			delivered: batchSize + 5
		});
	});

	test('each control is for its own status, and only for members', async () => {
		const { t, as, designer, templateId } = await seed();
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		expect(
			await errorCode(as('other-designer').mutation(api.campaigns.pause, { campaignId }))
		).toBe('FORBIDDEN');
		for (const control of [api.campaigns.resume, api.campaigns.cancel, api.campaigns.reschedule]) {
			expect(await errorCode(designer.mutation(control, { campaignId }))).toBe('WRONG_STATUS');
		}
		await fanOut(t);
		expect(await errorCode(designer.mutation(api.campaigns.pause, { campaignId }))).toBe(
			'WRONG_STATUS'
		);
	});
});

describe('rate limit', () => {
	test(`${publishLimit} publishes a day per publisher, with when the next is allowed`, async () => {
		const { t, designer, templateId } = await seed();
		const first = Date.now();
		for (let i = 0; i < publishLimit; i++) {
			await designer.action(api.campaigns.publish, publishArgs(templateId));
			await fanOut(t);
		}
		const refused = await designer.action(api.campaigns.publish, publishArgs(templateId)).then(
			() => null,
			(e: ConvexError<{ code: string; limit: number; retryAt: number }>) => e.data
		);
		expect(refused).toMatchObject({ code: 'RATE_LIMITED', limit: publishLimit });
		expect(refused!.retryAt).toBeGreaterThanOrEqual(first + 24 * hourMs);

		vi.setSystemTime(refused!.retryAt + 1);
		await designer.action(api.campaigns.publish, publishArgs(templateId));
	});

	test("a publisher's own limit replaces the default", async () => {
		const { t, designer, alderOak, templateId } = await seed();
		await t.run((ctx) => ctx.db.patch(alderOak, { publishLimit: publishLimit + 2 }));
		for (let i = 0; i < publishLimit + 2; i++) {
			await designer.action(api.campaigns.publish, publishArgs(templateId));
			await fanOut(t);
		}
		expect(await errorCode(designer.action(api.campaigns.publish, publishArgs(templateId)))).toBe(
			'RATE_LIMITED'
		);
	});

	test(`${testLimit} test sends an hour per member`, async () => {
		const { designer, templateId } = await seed();
		for (let i = 0; i < testLimit; i++) {
			await designer.action(api.campaigns.sendTest, testArgs(templateId));
		}
		expect(await errorCode(designer.action(api.campaigns.sendTest, testArgs(templateId)))).toBe(
			'RATE_LIMITED'
		);
		vi.setSystemTime(Date.now() + hourMs + 1);
		await designer.action(api.campaigns.sendTest, testArgs(templateId));
	});
});

describe('the Publish panel', () => {
	test('shows the follower total, the subject to start from and the latest campaign', async () => {
		const { t, designer, templateId } = await seed();
		expect(await designer.query(api.campaigns.forDraft, { templateId })).toEqual({
			publisher: 'Alder & Oak',
			followers: 2,
			subject: 'Autumn table',
			preheader: '',
			visibility: 'subscribers',
			promotionId: expect.any(String),
			latest: null,
			sent: null
		});

		await designer.action(api.campaigns.publish, publishArgs(templateId));
		expect(await designer.query(api.campaigns.forDraft, { templateId })).toMatchObject({
			latest: { status: 'publishing', audience: 2, delivered: 0, revisionNumber: 1 }
		});
		await fanOut(t);
		expect(await designer.query(api.campaigns.forDraft, { templateId })).toMatchObject({
			subject: 'The autumn table',
			preheader: 'Solid walnut, made to order',
			latest: { status: 'published', delivered: 2, draftChanged: false }
		});
		await designer.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 1,
			html: '<h1>Winter</h1>',
			css: ''
		});
		expect(await designer.query(api.campaigns.forDraft, { templateId })).toMatchObject({
			latest: { draftChanged: true }
		});
	});

	test('is empty for a gallery template, and refused to other publishers', async () => {
		const { as, designer, galleryId, templateId } = await seed();
		expect(await designer.query(api.campaigns.forDraft, { templateId: galleryId })).toBeNull();
		expect(
			await errorCode(as('other-designer').query(api.campaigns.forDraft, { templateId }))
		).toBe('FORBIDDEN');
	});

	test('the studio lists show publishing, then published with the delivered total', async () => {
		const { t, designer, alderOak, templateId } = await seed();
		await designer.action(api.campaigns.publish, publishArgs(templateId));
		const row = async () =>
			(await designer.query(api.studio.promotions, { publisherId: alderOak }))[0];
		expect(await row()).toMatchObject({ status: 'publishing', delivered: 0 });
		await fanOut(t);
		expect(await row()).toMatchObject({ status: 'published', delivered: 2 });
	});
});

describe('visibility', () => {
	const visibilityOf = (t: Fixture['t'], promotionId: Id<'promotions'>) =>
		t.run(async (ctx) => (await ctx.db.get(promotionId))!.visibility ?? 'subscribers');

	test('a promotion is subscribers only until made public', async () => {
		const { t, designer, templateId, promotionId } = await seed();
		expect(await visibilityOf(t, promotionId)).toBe('subscribers');
		await designer.action(api.campaigns.publish, publishArgs(templateId));
		expect(await visibilityOf(t, promotionId)).toBe('subscribers');
	});

	test('publishing can make it public; a later publish without a choice keeps it', async () => {
		const { t, designer, templateId, promotionId } = await seed();
		await designer.action(api.campaigns.publish, {
			...publishArgs(templateId),
			visibility: 'public'
		});
		await fanOut(t);
		expect(await visibilityOf(t, promotionId)).toBe('public');

		await designer.action(api.campaigns.publish, publishArgs(templateId));
		expect(await visibilityOf(t, promotionId)).toBe('public');
	});

	test('a publish that is refused leaves it as it was', async () => {
		const { t, designer, templateId, promotionId } = await seed();
		expect(
			await errorCode(
				designer.action(api.campaigns.publish, {
					...publishArgs(templateId),
					subject: ' ',
					visibility: 'public'
				})
			)
		).toBe('INVALID');
		expect(await visibilityOf(t, promotionId)).toBe('subscribers');
	});

	test('changing it makes no revision and changes no delivery', async () => {
		const { t, designer, templateId, promotionId } = await seed();
		await designer.action(api.campaigns.publish, publishArgs(templateId));
		await fanOut(t);
		const snapshot = () =>
			t.run(async (ctx) => ({
				revisions: await ctx.db.query('publicationRevisions').collect(),
				deliveries: await ctx.db.query('inboxDeliveries').collect(),
				currentRevisionId: (await ctx.db.get(promotionId))!.currentRevisionId
			}));
		const before = await snapshot();

		await designer.mutation(api.promotions.setVisibility, { promotionId, visibility: 'public' });
		expect(await visibilityOf(t, promotionId)).toBe('public');
		expect(await snapshot()).toEqual(before);

		await designer.mutation(api.promotions.setVisibility, {
			promotionId,
			visibility: 'subscribers'
		});
		expect(await visibilityOf(t, promotionId)).toBe('subscribers');
		expect(await snapshot()).toEqual(before);
	});

	test('only members of its publisher can set it', async () => {
		const { t, as, promotionId } = await seed();
		await t.run(async (ctx) => {
			const admin = await ctx.db.insert('users', {
				tokenIdentifier: 'clerk|admin',
				clerkId: 'admin'
			});
			await ctx.db.insert('platformRoles', { userId: admin, role: 'superadmin' });
			await ctx.db.insert('adminReverifications', {
				userId: admin,
				sid: 'sess_admin',
				verifiedAt: Date.now()
			});
		});
		const args = { promotionId, visibility: 'public' as const };

		for (const caller of [as('other-designer'), as('subscriber-0'), as('admin')]) {
			expect(await errorCode(caller.mutation(api.promotions.setVisibility, args))).toBe(
				'FORBIDDEN'
			);
		}
		expect(await errorCode(t.mutation(api.promotions.setVisibility, args))).toBe('UNAUTHENTICATED');
		expect(await visibilityOf(t, promotionId)).toBe('subscribers');
	});

	test('publishing another publisher’s draft as public is refused', async () => {
		const { t, as, templateId, promotionId } = await seed();
		expect(
			await errorCode(
				as('other-designer').action(api.campaigns.publish, {
					...publishArgs(templateId),
					visibility: 'public'
				})
			)
		).toBe('FORBIDDEN');
		expect(await visibilityOf(t, promotionId)).toBe('subscribers');
	});

	test('the publish panel and the studio list show the current choice', async () => {
		const { designer, templateId, promotionId, alderOak } = await seed();
		const shown = async () => ({
			panel: (await designer.query(api.campaigns.forDraft, { templateId }))?.visibility,
			list: (await designer.query(api.studio.promotions, { publisherId: alderOak })).find(
				(p) => p._id === promotionId
			)?.visibility
		});
		expect(await shown()).toEqual({ panel: 'subscribers', list: 'subscribers' });
		await designer.mutation(api.promotions.setVisibility, { promotionId, visibility: 'public' });
		expect(await shown()).toEqual({ panel: 'public', list: 'public' });
	});

	test('an unknown promotion is not found', async () => {
		const { t, designer, promotionId } = await seed();
		await t.run((ctx) => ctx.db.delete(promotionId));
		expect(
			await errorCode(
				designer.mutation(api.promotions.setVisibility, { promotionId, visibility: 'public' })
			)
		).toBe('NOT_FOUND');
	});
});

describe('held for review', () => {
	/** The fixture with Alder & Oak not verified yet, and a super admin. */
	async function unverified() {
		const fixture = await seed();
		await fixture.t.run(async (ctx) => {
			await ctx.db.patch(fixture.alderOak, { verifiedAt: undefined });
			const admin = await ctx.db.insert('users', {
				tokenIdentifier: 'clerk|admin',
				clerkId: 'admin'
			});
			await ctx.db.insert('platformRoles', { userId: admin, role: 'superadmin' });
			await ctx.db.insert('adminReverifications', {
				userId: admin,
				sid: 'sess_admin',
				verifiedAt: Date.now()
			});
		});
		return { ...fixture, admin: fixture.as('admin') };
	}

	const state = (t: Fixture['t'], campaignId: Id<'campaigns'>, promotionId: Id<'promotions'>) =>
		t.run(async (ctx) => ({
			status: (await ctx.db.get(campaignId))!.status,
			current: (await ctx.db.get(promotionId))!.currentRevisionId !== undefined,
			deliveries: (await ctx.db.query('inboxDeliveries').collect()).length
		}));

	test('a publisher who isn’t verified sends nothing until an admin approves', async () => {
		const { t, designer, admin, templateId, promotionId } = await unverified();
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		await fanOut(t);
		expect(await state(t, campaignId, promotionId)).toEqual({
			status: 'review',
			current: false,
			deliveries: 0
		});
		expect((await admin.query(api.admin.heldSends, {})).map((s) => s.campaignId)).toEqual([
			campaignId
		]);

		await admin.mutation(api.admin.approveSend, { campaignId });
		await fanOut(t);
		expect(await state(t, campaignId, promotionId)).toEqual({
			status: 'published',
			current: true,
			deliveries: 2
		});
		expect(await admin.query(api.admin.heldSends, {})).toEqual([]);
	});

	test('an approved scheduled send waits for its time', async () => {
		const { t, designer, admin, templateId, promotionId } = await unverified();
		const scheduledFor = Date.now() + 2 * 60 * 60 * 1000;
		const campaignId = await designer.action(api.campaigns.publish, {
			...publishArgs(templateId),
			scheduledFor
		});
		await admin.mutation(api.admin.approveSend, { campaignId });
		expect((await state(t, campaignId, promotionId)).status).toBe('scheduled');
		expect(await t.run(async (ctx) => (await ctx.db.get(campaignId))!.startedAt)).toBe(
			scheduledFor
		);
		await fanOut(t);
		expect((await state(t, campaignId, promotionId)).deliveries).toBe(2);
	});

	test('a rejected send never goes out, and the publisher sees the reason but not the note', async () => {
		const { t, designer, admin, templateId, promotionId } = await unverified();
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		expect(
			await errorCode(admin.mutation(api.admin.rejectSend, { campaignId, reason: 'Other' }))
		).toBe('NOTE_REQUIRED');
		await admin.mutation(api.admin.rejectSend, {
			campaignId,
			reason: 'Spam or misleading',
			note: 'Same offer as the suspended shop.'
		});
		await fanOut(t);
		expect(await state(t, campaignId, promotionId)).toEqual({
			status: 'rejected',
			current: false,
			deliveries: 0
		});
		const panel = await designer.query(api.campaigns.forDraft, { templateId });
		expect(panel?.latest).toMatchObject({
			status: 'rejected',
			rejectedReason: 'Spam or misleading'
		});
		expect(JSON.stringify(panel)).not.toContain('suspended shop');
		const { alderOak } = await t.run(async (ctx) => ({
			alderOak: (await ctx.db.get(promotionId))!.publisherId
		}));
		const rows = await designer.query(api.studio.promotions, { publisherId: alderOak });
		const row = rows.find((p) => p._id === promotionId);
		expect(row).toMatchObject({ status: 'rejected', removedReason: 'Spam or misleading' });
		// Approving a send that was already decided is refused.
		expect(await errorCode(admin.mutation(api.admin.approveSend, { campaignId }))).toBe(
			'WRONG_STATUS'
		);
		// It can be changed and published again.
		await designer.action(api.campaigns.publish, publishArgs(templateId));
	});

	test('the publisher can withdraw a held send, and a second publish waits for the first', async () => {
		const { t, designer, admin, templateId, promotionId } = await unverified();
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		expect(await errorCode(designer.action(api.campaigns.publish, publishArgs(templateId)))).toBe(
			'ALREADY_PUBLISHING'
		);
		await designer.mutation(api.campaigns.cancel, { campaignId });
		expect((await state(t, campaignId, promotionId)).status).toBe('canceled');
		expect(await admin.query(api.admin.heldSends, {})).toEqual([]);
	});

	test('verifying lets later sends go out without review, and every decision is audited', async () => {
		const { t, designer, admin, templateId, alderOak, promotionId } = await unverified();
		const held = await designer.action(api.campaigns.publish, publishArgs(templateId));
		await admin.mutation(api.admin.verify, { publisherId: alderOak });
		// The send already waiting still needs a decision.
		expect((await state(t, held, promotionId)).status).toBe('review');
		await admin.mutation(api.admin.approveSend, { campaignId: held });
		await fanOut(t);

		await designer.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 1,
			html: '<h1>Winter</h1>',
			css: ''
		});
		const next = await designer.action(api.campaigns.publish, publishArgs(templateId, 2));
		await fanOut(t);
		expect((await state(t, next, promotionId)).status).toBe('published');

		await admin.mutation(api.admin.unverify, { publisherId: alderOak });
		const actions = await t.run(async (ctx) =>
			(await ctx.db.query('auditEvents').collect()).map((event) => event.action)
		);
		expect(actions).toEqual(['publisher.verified', 'send.approved', 'publisher.unverified']);
	});

	test('Undo puts a rejected or not-yet-started approval back in review, and nothing else', async () => {
		const { t, designer, admin, templateId, promotionId } = await unverified();
		const scheduledFor = Date.now() + 2 * 60 * 60 * 1000;
		const campaignId = await designer.action(api.campaigns.publish, {
			...publishArgs(templateId),
			scheduledFor
		});
		await admin.mutation(api.admin.rejectSend, { campaignId, reason: 'Impersonation' });
		await admin.mutation(api.admin.reopenSend, { campaignId });
		expect((await state(t, campaignId, promotionId)).status).toBe('review');
		await admin.mutation(api.admin.approveSend, { campaignId });
		await admin.mutation(api.admin.reopenSend, { campaignId });
		expect((await state(t, campaignId, promotionId)).status).toBe('review');
		// Once it has gone out, there is nothing to undo.
		await admin.mutation(api.admin.approveSend, { campaignId });
		await fanOut(t);
		expect(await errorCode(admin.mutation(api.admin.reopenSend, { campaignId }))).toBe(
			'WRONG_STATUS'
		);
	});

	test('a verified publisher’s own scheduled send can’t be put into review', async () => {
		const { designer, admin, templateId } = await seed().then(async (fixture) => {
			await fixture.t.run(async (ctx) => {
				const user = await ctx.db.insert('users', {
					tokenIdentifier: 'clerk|admin',
					clerkId: 'admin'
				});
				await ctx.db.insert('platformRoles', { userId: user, role: 'superadmin' });
				await ctx.db.insert('adminReverifications', {
					userId: user,
					sid: 'sess_admin',
					verifiedAt: Date.now()
				});
			});
			return { ...fixture, admin: fixture.as('admin') };
		});
		const campaignId = await designer.action(api.campaigns.publish, {
			...publishArgs(templateId),
			scheduledFor: Date.now() + 2 * 60 * 60 * 1000
		});
		expect(await errorCode(admin.mutation(api.admin.reopenSend, { campaignId }))).toBe(
			'WRONG_STATUS'
		);
	});

	test('only a super admin decides, and suspending calls off a held send', async () => {
		const { t, designer, admin, templateId, alderOak, promotionId } = await unverified();
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		await expect(designer.mutation(api.admin.approveSend, { campaignId })).rejects.toThrow();
		await expect(designer.query(api.admin.heldSends, {})).rejects.toThrow();
		await admin.mutation(api.admin.suspend, {
			publisherId: alderOak,
			reason: 'Spam or misleading'
		});
		expect((await state(t, campaignId, promotionId)).status).toBe('canceled');
	});
});
