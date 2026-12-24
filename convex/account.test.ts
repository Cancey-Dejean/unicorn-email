import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import { publishRevision, storeArtifact } from './promotions';
import schema from './schema';
import { modules } from './test.setup';

beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});

/** Alder & Oak owned by Sam, with Priya too; Birch Lane owned by Sam alone; a reader, Jordan. */
async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string, name: string) =>
			ctx.db.insert('users', {
				tokenIdentifier: `clerk|${clerkId}`,
				clerkId,
				name,
				email: `${clerkId}@example.com`,
				imageUrl: `https://img.example/${clerkId}.png`
			});
		const sam = await user('sam', 'Sam Okafor');
		const priya = await user('priya', 'Priya Nair');
		const jordan = await user('jordan', 'Jordan Lee');
		const publisher = (name: string, slug: string) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Test publisher.',
				createdBy: sam
			});
		const alderOak = await publisher('Alder & Oak', 'alder-oak');
		const birchLane = await publisher('Birch Lane', 'birch-lane');
		for (const [publisherId, userId, role] of [
			[alderOak, sam, 'owner'],
			[alderOak, priya, 'owner'],
			[birchLane, sam, 'owner']
		] as const) {
			await ctx.db.insert('publisherMemberships', { publisherId, userId, role });
		}
		const promotionId = await ctx.db.insert('promotions', {
			publisherId: alderOak,
			title: 'Oak table',
			createdBy: priya,
			status: 'active'
		});
		const artifactId = await storeArtifact(ctx, {
			publisherId: alderOak,
			html: '<p>Oak</p>',
			css: ''
		});
		const revisionId = await publishRevision(ctx, {
			promotionId,
			artifactId,
			title: 'Oak table',
			preheader: '',
			publishedBy: priya
		});
		const subscriptionId = await ctx.db.insert('subscriptions', {
			subscriberId: jordan,
			publisherId: alderOak,
			consentedAt: 1000,
			source: 'brands'
		});
		const deliveryId = await ctx.db.insert('inboxDeliveries', {
			subscriberId: jordan,
			publisherId: alderOak,
			promotionId,
			revisionId,
			receivedAt: 2000,
			title: 'Oak table',
			preheader: '',
			publisherName: 'Alder & Oak',
			searchText: 'Oak table Alder & Oak',
			read: true,
			favorite: true,
			archived: false,
			hidden: false
		});
		const reportId = await ctx.db.insert('promotionReports', {
			promotionId,
			publisherId: alderOak,
			reporterId: jordan,
			revisionId,
			reason: 'Other',
			note: 'This is about me'
		});
		await ctx.db.insert('rateLimits', { key: `follow:${jordan}`, fullAt: 1 });
		await ctx.db.insert('rateLimits', { key: `follow:${priya}`, fullAt: 1 });
		return { sam, priya, jordan, alderOak, birchLane, subscriptionId, deliveryId, reportId };
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	return { t, as, ...ids };
}

const refusal = (promise: Promise<unknown>) =>
	promise.then(
		() => null,
		(e: unknown) => (e instanceof ConvexError ? e.data : String(e))
	);

describe('exportData', () => {
	test('holds the caller’s profile, follows, inbox state, reports and memberships', async () => {
		const { as, alderOak, deliveryId } = await seed();
		const keep = await as('jordan').mutation(api.labels.create, { name: 'Keep' });
		await as('jordan').mutation(api.labels.apply, {
			deliveryIds: [deliveryId],
			labelId: keep,
			on: true
		});
		await as('jordan').mutation(api.views.create, {
			name: 'Kept oak',
			folder: 'inbox',
			q: 'oak',
			publisherId: alderOak,
			labelId: keep
		});
		await as('jordan').mutation(api.subscriptions.setMuted, { publisherId: alderOak, muted: true });
		const data = await as('jordan').query(api.account.exportData, {});
		expect(data.profile).toEqual({ name: 'Jordan Lee', email: 'jordan@example.com' });
		expect(data.follows).toEqual([
			{ publisher: 'Alder & Oak', consentedAt: 1000, source: 'brands', muted: true }
		]);
		expect(data.labels).toEqual([{ name: 'Keep', color: 'sky' }]);
		expect(data.views).toEqual([
			{
				name: 'Kept oak',
				folder: 'inbox',
				search: 'oak',
				publisher: 'Alder & Oak',
				label: 'Keep',
				unreadOnly: false
			}
		]);
		expect(data.inbox).toEqual([
			{
				publisher: 'Alder & Oak',
				title: 'Oak table',
				receivedAt: 2000,
				read: true,
				favorite: true,
				archived: false,
				hidden: false,
				labels: ['Keep']
			}
		]);
		expect(data.reports).toMatchObject([
			{ title: 'Oak table', reason: 'Other', note: 'This is about me' }
		]);
		expect(data.publishers).toEqual([]);
		expect(data.notifications).toEqual({
			digest: false,
			frequency: 'daily',
			browser: false,
			browsers: 0
		});

		const owner = await as('priya').query(api.account.exportData, {});
		expect(owner.publishers).toEqual([{ publisher: 'Alder & Oak', role: 'owner' }]);
		// Nobody else's data.
		expect(owner.inbox).toEqual([]);
		expect(owner.follows).toEqual([]);
		expect(owner.reports).toEqual([]);
		expect(owner.labels).toEqual([]);
		expect(owner.views).toEqual([]);
	});

	test('needs someone signed in', async () => {
		const { t } = await seed();
		expect(await refusal(t.query(api.account.exportData, {}))).toEqual({
			code: 'UNAUTHENTICATED'
		});
	});
});

describe('deleteMine', () => {
	test('removes or anonymizes everything about the person', async () => {
		const { t, as, jordan, subscriptionId, deliveryId, reportId } = await seed();
		await t.run(async (ctx) => {
			await ctx.db.patch(subscriptionId, { notify: 'both' });
			await ctx.db.insert('notificationSettings', {
				userId: jordan,
				digest: true,
				frequency: 'daily',
				timeZone: 'Europe/London',
				browser: true,
				unsubscribeToken: 'token'
			});
			await ctx.db.insert('pushSubscriptions', {
				userId: jordan,
				endpoint: 'https://push.example.com/1',
				p256dh: 'key',
				auth: 'auth',
				createdAt: 0
			});
		});
		const keep = await as('jordan').mutation(api.labels.create, { name: 'Keep' });
		await as('jordan').mutation(api.labels.apply, {
			deliveryIds: [deliveryId],
			labelId: keep,
			on: true
		});
		await as('jordan').mutation(api.views.create, { name: 'Kept', folder: 'inbox', q: 'oak' });
		// Stores the inbox's folder counts (issue 80).
		await as('jordan').mutation(api.inbox.update, { deliveryIds: [deliveryId], read: true });
		await as('jordan').mutation(api.account.deleteMine, {});
		await t.finishAllScheduledFunctions(vi.runAllTimers);

		const data = await t.run(async (ctx) => ({
			user: await ctx.db.get(jordan),
			subscription: await ctx.db.get(subscriptionId),
			delivery: await ctx.db.get(deliveryId),
			report: await ctx.db.get(reportId),
			limits: await ctx.db.query('rateLimits').collect(),
			notifications: await ctx.db.query('notificationSettings').collect(),
			browsers: await ctx.db.query('pushSubscriptions').collect(),
			inboxCounts: await ctx.db.query('inboxCounts').collect(),
			organized: [
				...(await ctx.db.query('labels').collect()),
				...(await ctx.db.query('deliveryLabels').collect()),
				...(await ctx.db.query('savedViews').collect())
			]
		}));
		expect(data.notifications).toEqual([]);
		expect(data.organized).toEqual([]);
		expect(data.browsers).toEqual([]);
		expect(data.inboxCounts).toEqual([]);
		expect(data.user).toMatchObject({
			tokenIdentifier: `deleted|${jordan}`,
			clerkId: `deleted|${jordan}`,
			deletedAt: expect.any(Number)
		});
		expect(data.user?.name).toBeUndefined();
		expect(data.user?.email).toBeUndefined();
		expect(data.user?.imageUrl).toBeUndefined();
		// The consent record stays, revoked, so nothing more is delivered.
		expect(data.subscription?.revokedAt).toEqual(expect.any(Number));
		expect(data.subscription?.notify).toBeUndefined();
		expect(data.delivery).toBeNull();
		// The report still counts, without the note.
		expect(data.report?.reason).toBe('Other');
		expect(data.report?.note).toBeUndefined();
		expect(data.limits.map((l) => l.key)).not.toContain(`follow:${jordan}`);
		expect(data.limits).toHaveLength(1);

		// The same person's token no longer reaches the row.
		expect(await refusal(as('jordan').query(api.account.exportData, {}))).toEqual({
			code: 'UNAUTHENTICATED'
		});
	});

	test('erases an inbox larger than one batch', async () => {
		const { t, as, jordan, alderOak, deliveryId } = await seed();
		await t.run(async (ctx) => {
			const { _id, _creationTime, ...delivery } = (await ctx.db.get(deliveryId))!;
			for (let i = 0; i < 450; i++) await ctx.db.insert('inboxDeliveries', delivery);
			expect(delivery.publisherId).toBe(alderOak);
		});
		await as('jordan').mutation(api.account.deleteMine, {});
		await t.finishAllScheduledFunctions(vi.runAllTimers);
		const left = await t.run((ctx) =>
			ctx.db
				.query('inboxDeliveries')
				.withIndex('by_subscriber_received', (q) => q.eq('subscriberId', jordan))
				.collect()
		);
		expect(left).toEqual([]);
	});

	test('an only owner is refused, and nothing changes', async () => {
		const { t, as, sam } = await seed();
		expect(await as('sam').query(api.account.deleteBlockers, {})).toEqual(['Birch Lane']);
		expect(await refusal(as('sam').mutation(api.account.deleteMine, {}))).toEqual({
			code: 'ONLY_OWNER',
			publishers: ['Birch Lane']
		});
		expect((await t.run((ctx) => ctx.db.get(sam)))?.name).toBe('Sam Okafor');
	});

	test('a co-owner can leave, and the publisher’s other owner stays', async () => {
		const { t, as, alderOak, sam, priya } = await seed();
		expect(await as('priya').query(api.account.deleteBlockers, {})).toEqual([]);
		await as('priya').mutation(api.account.deleteMine, {});
		const members = await t.run((ctx) =>
			ctx.db
				.query('publisherMemberships')
				.withIndex('by_publisher_user', (q) => q.eq('publisherId', alderOak))
				.collect()
		);
		expect(members.map((m) => m.userId)).toEqual([sam]);
		// Priya's published work stays, with nothing to say who she was.
		const revisions = await t.run((ctx) => ctx.db.query('publicationRevisions').collect());
		expect(revisions.map((r) => r.publishedBy)).toEqual([priya]);
		expect((await t.run((ctx) => ctx.db.get(priya)))?.name).toBeUndefined();
	});
});

describe('eraseDeletedClerkUser', () => {
	test('erases a user deleted in Clerk, even an only owner', async () => {
		const { t, sam } = await seed();
		await t.mutation(internal.account.eraseDeletedClerkUser, { clerkId: 'sam' });
		expect((await t.run((ctx) => ctx.db.get(sam)))?.deletedAt).toEqual(expect.any(Number));
	});

	test('does nothing for someone already deleted from Account', async () => {
		const { t, as, jordan } = await seed();
		await as('jordan').mutation(api.account.deleteMine, {});
		const before = await t.run((ctx) => ctx.db.get(jordan));
		await t.mutation(internal.account.eraseDeletedClerkUser, { clerkId: 'jordan' });
		expect(await t.run((ctx) => ctx.db.get(jordan))).toEqual(before);
	});
});
