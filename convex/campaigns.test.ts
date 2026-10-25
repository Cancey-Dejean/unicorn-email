import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { batchSize } from './fanout';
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
				createdBy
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
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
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

describe('fan-out', () => {
	test('every active follower gets one delivery, in batches; nobody else gets one', async () => {
		const followers = batchSize * 2 + 5;
		const { t, designer, templateId, subscribers, unfollowed } = await seed({ followers });
		const campaignId = await designer.action(api.campaigns.publish, publishArgs(templateId));
		await fanOut(t);

		const result = await t.run(async (ctx) => ({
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
		expect(result.campaign).toMatchObject({
			status: 'published',
			audience: followers,
			delivered: followers,
			finishedAt: expect.any(Number)
		});
		expect(result.job).toMatchObject({ status: 'done', batches: 3 });
		expect(new Set(result.deliveries.map((d) => d.subscriberId))).toEqual(new Set(subscribers));
		expect(result.deliveries.some((d) => d.subscriberId === unfollowed)).toBe(false);
		expect(result.deliveries[0]).toMatchObject({ title: 'The autumn table', read: false });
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
			latest: null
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
