import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { deliver } from './deliveries';
import { analyticsSince } from './lib/analytics';
import { publishRevision, storeArtifact } from './promotions';
import schema from './schema';
import { modules } from './test.setup';

/**
 * Alder & Oak with its owner, and `followers` subscribers who each got the promotion from one
 * campaign, sent after counting began.
 */
async function seed(
	followers = 12,
	startedAt = analyticsSince + 1000,
	earlier: { title: string; count: number; at: number }[] = []
) {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const owner = await user('owner');
		await user('stranger');
		const publisherId = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Furniture.',
			createdBy: owner
		});
		await ctx.db.insert('publisherMemberships', { publisherId, userId: owner, role: 'owner' });
		const send = async (title: string, count: number, at: number) => {
			const promotionId = await ctx.db.insert('promotions', {
				publisherId,
				title,
				createdBy: owner,
				status: 'active'
			});
			const artifactId = await storeArtifact(ctx, {
				publisherId,
				html: `<p>${title}</p>`,
				css: ''
			});
			const revisionId = await publishRevision(ctx, {
				promotionId,
				artifactId,
				title,
				preheader: '',
				publishedBy: owner
			});
			const campaignId = await ctx.db.insert('campaigns', {
				publisherId,
				promotionId,
				revisionId,
				createdBy: owner,
				status: 'published',
				idempotencyKey: title,
				audience: count,
				delivered: count,
				startedAt: at
			});
			const people: { clerkId: string; deliveryId: Id<'inboxDeliveries'> }[] = [];
			for (let i = 0; i < count; i++) {
				const clerkId = `${title}-${i}`;
				const subscriberId = await user(clerkId);
				await ctx.db.insert('subscriptions', {
					subscriberId,
					publisherId,
					consentedAt: 0,
					source: 'seed'
				});
				people.push({ clerkId, deliveryId: (await deliver(ctx, { campaignId, subscriberId }))! });
			}
			return { promotionId, people };
		};
		const before: Id<'promotions'>[] = [];
		for (const e of earlier) before.push((await send(e.title, e.count, e.at)).promotionId);
		const main = await send('autumn', followers, startedAt);
		return { publisherId, before, ...main };
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	return { t, as, owner: as('owner'), ...ids };
}

async function errorCode(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string }>).data.code;
}

describe('the report', () => {
	test('counts opens, full-screen opens, favorites and unfollows once each', async () => {
		const { as, owner, people, promotionId, publisherId } = await seed(12);
		for (const { clerkId, deliveryId } of people.slice(0, 11)) {
			const reader = as(clerkId);
			await reader.mutation(api.inbox.opened, { deliveryId });
			await reader.mutation(api.inbox.opened, { deliveryId, fullScreen: true });
			// Opening again counts nothing more.
			await reader.mutation(api.inbox.opened, { deliveryId, fullScreen: true });
			await reader.mutation(api.inbox.update, { deliveryIds: [deliveryId], favorite: true });
			await reader.mutation(api.subscriptions.unfollow, { publisherId });
		}
		const { totals, countingSince, usual } = await owner.query(api.analytics.report, {
			promotionId
		});
		expect(totals).toEqual({
			delivered: 12,
			opened: 11,
			expanded: 11,
			favorited: 11,
			unfollowed: 11
		});
		expect(countingSince).toBeUndefined();
		expect(usual).toBeNull();

		// Unfavoriting takes one back, which drops the total below 10 people: hidden.
		for (const { clerkId, deliveryId } of people.slice(0, 2)) {
			await as(clerkId).mutation(api.inbox.update, { deliveryIds: [deliveryId], favorite: false });
		}
		expect((await owner.query(api.analytics.report, { promotionId })).totals.favorited).toBeNull();
	});

	test('marking read from the list isn’t an open', async () => {
		const { as, owner, people, promotionId } = await seed(12);
		for (const { clerkId, deliveryId } of people) {
			await as(clerkId).mutation(api.inbox.update, { deliveryIds: [deliveryId], read: true });
		}
		expect((await owner.query(api.analytics.report, { promotionId })).totals.opened).toBeNull();
	});

	test('a send to fewer than 10 people shows no numbers at all', async () => {
		const { as, owner, people, promotionId } = await seed(9);
		for (const { clerkId, deliveryId } of people) {
			await as(clerkId).mutation(api.inbox.opened, { deliveryId });
		}
		expect((await owner.query(api.analytics.report, { promotionId })).totals).toEqual({
			delivered: null,
			opened: null,
			expanded: null,
			favorited: null,
			unfollowed: null
		});
	});

	test('nothing names a subscriber', async () => {
		const { as, owner, people, promotionId, publisherId } = await seed(12);
		for (const { clerkId, deliveryId } of people) {
			await as(clerkId).mutation(api.inbox.opened, { deliveryId });
		}
		const text = JSON.stringify([
			await owner.query(api.analytics.report, { promotionId }),
			await owner.query(api.analytics.sent, { publisherId })
		]);
		for (const { clerkId, deliveryId } of people) {
			expect(text).not.toContain(clerkId);
			expect(text).not.toContain(deliveryId);
		}
	});

	test('only members see it, and only for a promotion that went out', async () => {
		const { t, as, owner, promotionId, publisherId } = await seed(12);
		expect(await errorCode(as('stranger').query(api.analytics.report, { promotionId }))).toBe(
			'FORBIDDEN'
		);
		expect(await errorCode(as('stranger').query(api.analytics.sent, { publisherId }))).toBe(
			'FORBIDDEN'
		);
		const draft = await t.run(async (ctx) =>
			ctx.db.insert('promotions', {
				publisherId,
				title: 'Draft',
				createdBy: (await ctx.db.query('users').first())!._id,
				status: 'active'
			})
		);
		expect(await errorCode(owner.query(api.analytics.report, { promotionId: draft }))).toBe(
			'NOT_SENT'
		);
		expect(await errorCode(owner.query(api.analytics.report, { promotionId: 'not-an-id' }))).toBe(
			'NOT_FOUND'
		);
	});

	test('usual sums the three sends before, skipping small ones', async () => {
		const at = analyticsSince + 1000;
		const { owner, promotionId, publisherId } = await seed(12, at + 10_000, [
			{ title: 'oldest', count: 20, at },
			{ title: 'tiny', count: 5, at: at + 1000 },
			{ title: 'older', count: 10, at: at + 2000 },
			{ title: 'old', count: 11, at: at + 3000 },
			{ title: 'recent', count: 13, at: at + 4000 }
		]);
		const { usual } = await owner.query(api.analytics.report, { promotionId });
		// recent, old and older: tiny is too small, and oldest is a fourth.
		expect(usual?.delivered).toBe(13 + 11 + 10);
		const sent = await owner.query(api.analytics.sent, { publisherId });
		expect(sent.map((s) => s.title)).toEqual([
			'autumn',
			'recent',
			'old',
			'older',
			'tiny',
			'oldest'
		]);
	});

	test('a send from before counting began says when counting started', async () => {
		const { owner, promotionId } = await seed(12, analyticsSince - 5000);
		expect((await owner.query(api.analytics.report, { promotionId })).countingSince).toBe(
			analyticsSince
		);
	});
});
