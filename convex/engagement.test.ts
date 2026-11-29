import { convexTest } from 'convex-test';
import { describe, expect, test, vi } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { deliver } from './deliveries';
import { minimumCohort } from './lib/analytics';
import { publishRevision, storeArtifact, storeInteractiveArtifact } from './promotions';
import schema from './schema';
import { modules } from './test.setup';

// Engagement from interactive promotions (ADR-004, issue 76; threat model T7): an event name
// only, counted once per delivery and event, only for events the revision's components list, and
// shown to the publisher only as totals at or above the minimum cohort.

vi.mock('../lib/interactive/registry', async () => ({
	registry: (await import('../lib/interactive/registry.fixture')).fixtureRegistry
}));

async function seed({ followers = minimumCohort, interactive = true } = {}) {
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
		const promotionId = await ctx.db.insert('promotions', {
			publisherId,
			title: 'Sale',
			createdBy: owner,
			status: 'active'
		});
		const artifactId = await storeArtifact(ctx, { publisherId, html: '<p>Sale</p>', css: '' });
		const interactiveArtifactId = interactive
			? await storeInteractiveArtifact(ctx, {
					publisherId,
					html: '<p>Sale</p><unicorn-slot></unicorn-slot>',
					css: '',
					manifest: [{ name: 'countdown', version: '1.0.0', props: { label: 'Ends' } }]
				})
			: undefined;
		const revisionId = await publishRevision(ctx, {
			promotionId,
			artifactId,
			interactiveArtifactId,
			title: 'Sale',
			preheader: '',
			publishedBy: owner
		});
		const campaignId = await ctx.db.insert('campaigns', {
			publisherId,
			promotionId,
			revisionId,
			createdBy: owner,
			status: 'published',
			idempotencyKey: 'sale',
			audience: followers,
			delivered: followers,
			startedAt: Date.UTC(2026, 10, 29)
		});
		const people: { clerkId: string; deliveryId: Id<'inboxDeliveries'> }[] = [];
		for (let i = 0; i < followers; i++) {
			const clerkId = `reader-${i}`;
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
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	return { t, as, owner: as('owner'), ...ids };
}

describe('inbox.engaged', () => {
	test('counts each delivery once per event, however often it is reported', async () => {
		const { as, owner, people, promotionId, t } = await seed();
		for (const { clerkId, deliveryId } of people) {
			for (let i = 0; i < 3; i++) {
				await as(clerkId).mutation(api.inbox.engaged, { deliveryId, event: 'opened' });
			}
		}
		expect(await owner.query(api.analytics.engagement, { promotionId })).toEqual([
			{ event: 'opened', count: minimumCohort }
		]);
		expect(await t.run((ctx) => ctx.db.query('promotionEngagements').collect())).toHaveLength(
			minimumCohort
		);
	});

	test('an event the components don’t list is dropped', async () => {
		const { as, people, t } = await seed();
		const { clerkId, deliveryId } = people[0];
		for (const event of ['not-listed', 'Opened', 'opened; DROP', 'x'.repeat(100)]) {
			await as(clerkId).mutation(api.inbox.engaged, { deliveryId, event });
		}
		expect(await t.run((ctx) => ctx.db.query('engagementCounts').collect())).toEqual([]);
	});

	test('a static promotion counts no engagement', async () => {
		const { as, people, t } = await seed({ interactive: false });
		await as(people[0].clerkId).mutation(api.inbox.engaged, {
			deliveryId: people[0].deliveryId,
			event: 'opened'
		});
		expect(await t.run((ctx) => ctx.db.query('engagementCounts').collect())).toEqual([]);
	});

	test('someone else’s delivery, or one taken down, counts nothing', async () => {
		const { as, people, promotionId, t } = await seed();
		await as('stranger').mutation(api.inbox.engaged, {
			deliveryId: people[0].deliveryId,
			event: 'opened'
		});
		await as(people[1].clerkId).mutation(api.inbox.engaged, {
			deliveryId: 'not-an-id',
			event: 'opened'
		});
		await t.run((ctx) => ctx.db.patch(promotionId, { status: 'removed' }));
		await as(people[2].clerkId).mutation(api.inbox.engaged, {
			deliveryId: people[2].deliveryId,
			event: 'opened'
		});
		expect(await t.run((ctx) => ctx.db.query('engagementCounts').collect())).toEqual([]);
	});

	test('signed out, it is refused', async () => {
		const { t, people } = await seed();
		await expect(
			t.mutation(api.inbox.engaged, { deliveryId: people[0].deliveryId, event: 'opened' })
		).rejects.toThrow();
	});
});

describe('analytics.engagement', () => {
	test('a count from fewer than the minimum cohort is null', async () => {
		const { as, owner, people, promotionId } = await seed({ followers: minimumCohort + 2 });
		for (const { clerkId, deliveryId } of people.slice(0, minimumCohort - 1)) {
			await as(clerkId).mutation(api.inbox.engaged, { deliveryId, event: 'opened' });
		}
		expect(await owner.query(api.analytics.engagement, { promotionId })).toEqual([
			{ event: 'opened', count: null }
		]);
	});

	test('a send to fewer than the minimum cohort shows nothing', async () => {
		const { as, owner, people, promotionId } = await seed({ followers: minimumCohort - 1 });
		for (const { clerkId, deliveryId } of people) {
			await as(clerkId).mutation(api.inbox.engaged, { deliveryId, event: 'opened' });
		}
		expect(await owner.query(api.analytics.engagement, { promotionId })).toEqual([]);
	});

	test('only the publisher’s members may read it', async () => {
		const { as, promotionId, people } = await seed();
		await expect(as('stranger').query(api.analytics.engagement, { promotionId })).rejects.toThrow();
		await expect(
			as(people[0].clerkId).query(api.analytics.engagement, { promotionId })
		).rejects.toThrow();
	});
});
