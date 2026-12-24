import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import { inviteLifetimeMs } from './lib/team';
import type { PlanId } from './lib/plans';
import schema from './schema';
import { modules } from './test.setup';

const day = 24 * 60 * 60_000;
/** October 12, 2026, midday UTC. */
const today = Date.UTC(2026, 9, 12, 12);
const october = Date.UTC(2026, 9, 1);
const november = Date.UTC(2026, 10, 1);
const december = Date.UTC(2026, 11, 1);

beforeEach(() => {
	vi.useFakeTimers();
	vi.setSystemTime(today);
});
afterEach(() => {
	vi.useRealTimers();
});

/**
 * Alder & Oak, verified, on `plan`, with an owner, an admin and a designer, and a promotion ready
 * to publish. Plans are switched on unless `on` is false.
 */
async function seed({ plan, on = true }: { plan?: PlanId; on?: boolean } = {}) {
	const t = convexTest(schema, modules);
	const publisherId = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', {
				tokenIdentifier: `clerk|${clerkId}`,
				clerkId,
				name: clerkId,
				email: `${clerkId}@example.com`
			});
		const owner = await user('owner');
		const id = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Furniture.',
			createdBy: owner,
			verifiedAt: 0,
			// The daily limit counts rows made today, as every earlier send here is.
			publishLimit: 1000,
			plan
		});
		const add = async (userId: Id<'users'>, role: Doc<'publisherMemberships'>['role']) =>
			await ctx.db.insert('publisherMemberships', { publisherId: id, userId, role });
		await add(owner, 'owner');
		await add(await user('admin'), 'publisher_admin');
		await add(await user('designer'), 'designer');
		await user('stranger');
		return id;
	});
	if (on) await t.mutation(internal.featureFlags.set, { name: 'plans', enabled: true });
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	const designer = as('designer');

	/** A new promotion's draft. */
	const draft = async () => {
		const galleryId = await designer.mutation(api.templates.create, { publisherId, name: 'Base' });
		await designer.mutation(api.templates.autosave, {
			templateId: galleryId,
			expectedVersion: 1,
			html: '<h1>Autumn</h1>',
			css: ''
		});
		return await designer.mutation(api.templates.startPromotion, {
			templateId: galleryId,
			title: 'Autumn'
		});
	};
	const { promotionId, templateId } = await draft();
	const publish = (scheduledFor?: number, of = templateId) =>
		designer.action(api.campaigns.publish, {
			templateId: of,
			version: 1,
			subject: 'The autumn table',
			preheader: '',
			idempotencyKey: crypto.randomUUID(),
			scheduledFor
		});
	/** Sends already made, as rows: `n` of them starting at `startedAt`. */
	const sent = (n: number, startedAt: number, fields: Partial<Doc<'campaigns'>> = {}) =>
		t.run(async (ctx) => {
			const user = (await ctx.db.query('users').first())!;
			const artifactId = await ctx.db.insert('renderArtifacts', {
				publisherId,
				html: '',
				css: '',
				contentHash: 'earlier',
				byteSize: 0
			});
			const revisionId = await ctx.db.insert('publicationRevisions', {
				promotionId,
				publisherId,
				number: 1,
				title: 'Earlier',
				preheader: '',
				artifactId,
				publishedBy: user._id,
				publishedAt: startedAt
			});
			for (let i = 0; i < n; i++) {
				await ctx.db.insert('campaigns', {
					publisherId,
					promotionId,
					revisionId,
					createdBy: user._id,
					status: 'published',
					idempotencyKey: `sent-${startedAt}-${i}-${fields.status}`,
					audience: 1,
					delivered: 1,
					startedAt,
					...fields
				});
			}
		});
	const followers = (count: number) =>
		t.run(async (ctx) => {
			const row = await ctx.db.query('followerCounts').first();
			if (row) await ctx.db.patch(row._id, { count });
			else await ctx.db.insert('followerCounts', { publisherId, count });
		});
	const usage = (clerkId = 'owner') => as(clerkId).query(api.plans.usage, { publisherId });
	const publisher = () => t.run(async (ctx) => (await ctx.db.get(publisherId))!);
	/** The "almost used up" emails waiting to go. */
	const emails = () =>
		t.run(async (ctx) =>
			(await ctx.db.system.query('_scheduled_functions').collect())
				.filter((f) => f.name === 'planEmails:nearLimit')
				.map((f) => f.args[0] as { kind: string; used: number; about: number })
		);
	return {
		t,
		as,
		designer,
		draft,
		publish,
		sent,
		followers,
		usage,
		publisher,
		emails,
		publisherId,
		templateId
	};
}

async function refusal(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string }>).data;
}

describe('switched off', () => {
	test('nothing is limited, nobody is emailed and there is no plan to see', async () => {
		const { as, publish, sent, followers, usage, emails, publisherId } = await seed({ on: false });
		await sent(50, october);
		await followers(500_000);
		await publish();
		await as('admin').mutation(api.team.invite, {
			publisherId,
			email: 'new@example.com',
			role: 'designer'
		});
		expect(await usage()).toBeNull();
		expect(await emails()).toEqual([]);
		expect(
			await refusal(as('owner').mutation(api.plans.moveDown, { publisherId, plan: 'starter' }))
		).toEqual({ code: 'NOT_AVAILABLE' });
	});
});

describe('sends a month', () => {
	test('the last one goes; the next is refused and leaves nothing behind', async () => {
		const { t, publish, sent, draft, templateId, designer } = await seed({ plan: 'studio' });
		await sent(11, october);
		await publish();
		const other = await draft();
		const before = await t.run((ctx) => ctx.db.query('publicationRevisions').collect());
		expect(await refusal(publish(undefined, other.templateId))).toEqual({
			code: 'PLAN_LIMIT',
			kind: 'sends',
			plan: 'studio',
			limit: 12,
			used: 12,
			month: october
		});
		expect(await t.run((ctx) => ctx.db.query('publicationRevisions').collect())).toEqual(before);
		// The panel is told beforehand, too.
		expect(await designer.query(api.campaigns.forDraft, { templateId })).toMatchObject({
			planLimit: { kind: 'sends', used: 12 }
		});
	});

	test('one for next month goes on next month’s, from its first moment', async () => {
		const { publish, sent, draft } = await seed({ plan: 'studio' });
		await sent(12, today - day);
		await publish(november);
		const { templateId } = await draft();
		expect(await refusal(publish(november - 60_000, templateId))).toMatchObject({
			month: october
		});
	});

	test('a scheduled send holds its place, and gives it back when it is cancelled', async () => {
		const { publish, sent, draft, designer } = await seed({ plan: 'studio' });
		await sent(11, november);
		const campaignId = await publish(november + day);
		const { templateId } = await draft();
		expect(await refusal(publish(november + 2 * day, templateId))).toMatchObject({
			month: november
		});
		await designer.mutation(api.campaigns.cancel, { campaignId });
		await publish(november + 2 * day, templateId);
	});

	test('ones refused or called off before anyone got them don’t count', async () => {
		const { usage, sent } = await seed({ plan: 'studio' });
		await sent(2, october, { status: 'rejected', delivered: 0 });
		await sent(2, october, { status: 'canceled', delivered: 0 });
		await sent(1, october, { status: 'canceled', delivered: 3 });
		await sent(1, october, { status: 'review', delivered: 0 });
		expect((await usage())!.sends).toBe(2);
	});

	test('repeating a request at the limit still answers with the send it made', async () => {
		const { designer, sent, templateId } = await seed({ plan: 'studio' });
		await sent(11, october);
		const args = {
			templateId,
			version: 1,
			subject: 'Autumn',
			preheader: '',
			idempotencyKey: 'once'
		};
		const first = await designer.action(api.campaigns.publish, args);
		expect(await designer.action(api.campaigns.publish, args)).toBe(first);
	});

	test('rescheduling within a full month is fine; into another full month is refused', async () => {
		const { publish, sent, designer } = await seed({ plan: 'studio' });
		await sent(11, october);
		await sent(12, november);
		const campaignId = await publish(today + day);
		const move = (scheduledFor: number) =>
			designer.mutation(api.campaigns.reschedule, { campaignId, scheduledFor });
		await move(today + 2 * day);
		expect(await refusal(move(november + day))).toMatchObject({ kind: 'sends', month: november });
		await move(december);
	});

	test('test sends don’t count', async () => {
		const { designer, sent, usage, templateId } = await seed({ plan: 'studio' });
		await sent(12, october);
		await designer.action(api.campaigns.sendTest, {
			templateId,
			version: 1,
			subject: 'Autumn',
			preheader: ''
		});
		expect((await usage())!.sends).toBe(12);
	});
});

describe('followers', () => {
	test('exactly the limit can be sent to; one more waits', async () => {
		const { publish, followers, draft } = await seed({ plan: 'studio' });
		await followers(25_000);
		await publish();
		await followers(25_001);
		const { templateId } = await draft();
		expect(await refusal(publish(undefined, templateId))).toEqual({
			code: 'PLAN_LIMIT',
			kind: 'followers',
			plan: 'studio',
			limit: 25_000,
			used: 25_001
		});
	});

	test('people can follow past the limit', async () => {
		const { as, followers, usage, publisherId } = await seed({ plan: 'studio' });
		await followers(25_000);
		await as('stranger').mutation(api.subscriptions.follow, { publisherId, source: 'brands' });
		expect((await usage())!.followers).toBe(25_001);
	});
});

describe('team seats', () => {
	const invite = (s: Awaited<ReturnType<typeof seed>>, email: string) =>
		s.as('admin').mutation(api.team.invite, {
			publisherId: s.publisherId,
			email,
			role: 'designer'
		});

	test('a waiting invite holds its seat until it is withdrawn', async () => {
		const s = await seed({ plan: 'studio' });
		const first = await invite(s, 'a@example.com');
		await invite(s, 'b@example.com');
		expect(await refusal(invite(s, 'c@example.com'))).toEqual({
			code: 'PLAN_LIMIT',
			kind: 'seats',
			plan: 'studio',
			limit: 5,
			used: 5
		});
		// Emailing one again takes no other seat.
		await s.as('admin').mutation(api.team.resend, { inviteId: first });
		await invite(s, 'a@example.com');
		await s.as('admin').mutation(api.team.withdraw, { inviteId: first });
		await invite(s, 'c@example.com');
	});

	test('an expired invite gives its seat back, and needs one to be emailed again', async () => {
		const s = await seed({ plan: 'studio' });
		const first = await invite(s, 'a@example.com');
		vi.setSystemTime(today + inviteLifetimeMs + 1);
		expect(await s.usage()).toMatchObject({ members: 3, invites: 0 });
		await invite(s, 'b@example.com');
		await invite(s, 'c@example.com');
		expect(
			await refusal(s.as('admin').mutation(api.team.resend, { inviteId: first }))
		).toMatchObject({ kind: 'seats' });
		expect(await refusal(invite(s, 'a@example.com'))).toMatchObject({ kind: 'seats' });
	});
});

describe('changing the plan', () => {
	test('moving down waits for the 1st, and can be called off until then', async () => {
		const { as, usage, publisherId } = await seed({ plan: 'brand' });
		const owner = as('owner');
		await owner.mutation(api.plans.moveDown, { publisherId, plan: 'studio' });
		expect(await usage()).toMatchObject({
			plan: 'brand',
			next: { plan: 'studio', at: november }
		});
		await owner.mutation(api.plans.stay, { publisherId });
		expect(await usage()).toMatchObject({ plan: 'brand', next: null });

		await owner.mutation(api.plans.moveDown, { publisherId, plan: 'studio' });
		vi.setSystemTime(november);
		expect(await usage()).toMatchObject({ plan: 'studio', next: null });
		// Too late to call off: that would be moving up without paying.
		await owner.mutation(api.plans.stay, { publisherId });
		expect(await usage()).toMatchObject({ plan: 'studio', next: null });
	});

	test('a send for after the 1st is held to the smaller plan', async () => {
		const { as, publish, sent, publisherId } = await seed({ plan: 'brand' });
		await sent(12, november);
		await as('owner').mutation(api.plans.moveDown, { publisherId, plan: 'studio' });
		expect(await refusal(publish(november + day))).toMatchObject({ plan: 'studio', limit: 12 });
		await publish(today + day);
	});

	test('so are invites, from when it is chosen', async () => {
		const { as, publisherId } = await seed({ plan: 'brand' });
		await as('owner').mutation(api.plans.moveDown, { publisherId, plan: 'studio' });
		const invite = (email: string) =>
			as('admin').mutation(api.team.invite, { publisherId, email, role: 'designer' });
		await invite('a@example.com');
		await invite('b@example.com');
		expect(await refusal(invite('c@example.com'))).toMatchObject({ plan: 'studio', limit: 5 });
	});

	test('a plan too small for what they have now is refused, saying for what', async () => {
		const { as, followers, sent, publisherId } = await seed({ plan: 'brand' });
		await followers(26_000);
		await sent(13, december);
		const down = (plan: PlanId) => as('owner').mutation(api.plans.moveDown, { publisherId, plan });
		expect(await refusal(down('studio'))).toEqual({
			code: 'TOO_SMALL',
			kinds: ['followers', 'sends']
		});
		expect(await refusal(down('starter'))).toEqual({
			code: 'TOO_SMALL',
			kinds: ['followers', 'sends', 'seats']
		});
	});

	test('nobody can move up in the app, as nothing takes the payment', async () => {
		const { as, publisherId, publisher } = await seed();
		for (const plan of ['starter', 'studio', 'brand'] as const) {
			expect(
				await refusal(as('owner').mutation(api.plans.moveDown, { publisherId, plan }))
			).toEqual({ code: 'NOT_SMALLER' });
		}
		expect((await publisher()).plan).toBeUndefined();
	});

	test('only the owner changes it; the team sees it, and nobody else does', async () => {
		const { as, usage, publisherId } = await seed({ plan: 'brand' });
		for (const who of ['admin', 'designer', 'stranger']) {
			expect(
				await refusal(as(who).mutation(api.plans.moveDown, { publisherId, plan: 'studio' }))
			).toEqual({ code: 'FORBIDDEN' });
			expect(await refusal(as(who).mutation(api.plans.stay, { publisherId }))).toEqual({
				code: 'FORBIDDEN'
			});
		}
		expect(await usage('designer')).toMatchObject({ youOwn: false, ownerName: 'owner' });
		expect(await usage('owner')).toMatchObject({ youOwn: true });
		expect(await refusal(usage('stranger'))).toEqual({ code: 'FORBIDDEN' });
	});

	test('the command line sets it at once', async () => {
		const { t, as, usage, publisherId } = await seed({ plan: 'brand' });
		await as('owner').mutation(api.plans.moveDown, { publisherId, plan: 'studio' });
		await t.mutation(internal.plans.set, { slug: 'alder-oak', plan: 'brand' });
		expect(await usage()).toMatchObject({ plan: 'brand', next: null });
		expect(
			await refusal(t.mutation(internal.plans.set, { slug: 'no-one', plan: 'brand' }))
		).toEqual({ code: 'NOT_FOUND' });
	});
});

describe('telling the owner', () => {
	test('once a month, when four fifths of the sends are used', async () => {
		const { publish, sent, draft, emails } = await seed({ plan: 'studio' });
		await sent(8, october);
		await publish();
		expect(await emails()).toEqual([]);
		await publish(undefined, (await draft()).templateId);
		await publish(undefined, (await draft()).templateId);
		expect(await emails()).toMatchObject([{ kind: 'sends', used: 10, about: october }]);
		await sent(9, november);
		await publish(november, (await draft()).templateId);
		expect((await emails()).map((e) => e.about)).toEqual([october, november]);
	});

	test('once for the follower limit, not at every follow', async () => {
		const { as, followers, emails, publisherId } = await seed({ plan: 'studio' });
		await followers(19_999);
		await as('stranger').mutation(api.subscriptions.follow, { publisherId, source: 'brands' });
		await as('designer').mutation(api.subscriptions.follow, { publisherId, source: 'brands' });
		expect(await emails()).toMatchObject([{ kind: 'followers', used: 20_000, about: 25_000 }]);
	});

	test('it goes to the owner, and to nobody once plans are off', async () => {
		const { t, publisherId } = await seed({ plan: 'studio' });
		const to = () => t.query(internal.plans.forEmail, { publisherId });
		expect(await to()).toEqual({ to: 'owner@example.com', publisherName: 'Alder & Oak' });
		await t.mutation(internal.featureFlags.set, { name: 'plans', enabled: false });
		expect(await to()).toBeNull();
	});
});
