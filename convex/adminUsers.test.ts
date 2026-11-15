import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import { publishRevision, storeArtifact } from './promotions';
import schema from './schema';
import { modules } from './test.setup';

/**
 * A SuperAdmin, Alder & Oak's owner (who follows two brands and reported once), a subscriber,
 * and a deleted account.
 */
async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string, name?: string, email?: string, deletedAt?: number) =>
			ctx.db.insert('users', {
				tokenIdentifier: `clerk|${clerkId}`,
				clerkId,
				name,
				email,
				deletedAt
			});
		const admin = await user('admin', 'Morgan Reyes', 'morgan@unicornemail.com');
		const owner = await user('owner', 'Hannah Okafor', 'hannah@alderandoak.com');
		const subscriber = await user('subscriber', 'Ava Brooks', 'ava@example.com');
		await user('gone', undefined, undefined, 1);
		await ctx.db.insert('platformRoles', { userId: admin, role: 'superadmin' });
		const publisher = (name: string, slug: string) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Things.',
				createdBy: owner
			});
		const alderOak = await publisher('Alder & Oak', 'alder-oak');
		const birchLane = await publisher('Birch Lane', 'birch-lane');
		await ctx.db.insert('publisherMemberships', {
			publisherId: alderOak,
			userId: owner,
			role: 'owner'
		});
		for (const publisherId of [alderOak, birchLane]) {
			await ctx.db.insert('subscriptions', {
				subscriberId: owner,
				publisherId,
				consentedAt: 0,
				source: 'seed'
			});
		}
		// An unfollowed brand doesn't count.
		await ctx.db.insert('subscriptions', {
			subscriberId: subscriber,
			publisherId: birchLane,
			consentedAt: 0,
			source: 'seed',
			revokedAt: 5
		});
		return { admin, owner, subscriber, alderOak };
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
	return { t, ...ids, asAdmin: as('admin'), asOwner: as('owner') };
}

async function errorCode(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string }>).data.code;
}

describe('admin.users', () => {
	test('only a SuperAdmin can look users up', async () => {
		const { asOwner, owner } = await seed();
		expect(await errorCode(asOwner.query(api.admin.users, {}))).toBe('FORBIDDEN');
		expect(await errorCode(asOwner.query(api.admin.user, { userId: owner }))).toBe('FORBIDDEN');
	});

	test('everyone by name, without deleted accounts; search matches name or email', async () => {
		const { asAdmin } = await seed();
		const all = await asAdmin.query(api.admin.users, {});
		expect(all.more).toBe(false);
		expect(all.users.map((u) => [u.name, u.superAdmin])).toEqual([
			['Ava Brooks', false],
			['Hannah Okafor', false],
			['Morgan Reyes', true]
		]);
		expect(
			(await asAdmin.query(api.admin.users, { search: ' ALDERANDOAK ' })).users.map((u) => u.name)
		).toEqual(['Hannah Okafor']);
		expect((await asAdmin.query(api.admin.users, { search: 'brooks' })).users).toHaveLength(1);
		expect((await asAdmin.query(api.admin.users, { search: 'nobody' })).users).toEqual([]);
	});
});

describe('admin.user', () => {
	test('memberships, and follows and reports as counts only', async () => {
		const { t, asAdmin, owner, subscriber, alderOak } = await seed();
		await t.run(async (ctx) => {
			const promotionId = await ctx.db.insert('promotions', {
				publisherId: alderOak,
				title: 'Oak table',
				createdBy: owner,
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
				publishedBy: owner
			});
			await ctx.db.insert('promotionReports', {
				promotionId,
				publisherId: alderOak,
				reporterId: owner,
				revisionId,
				reason: 'Spam or misleading'
			});
		});
		const found = await asAdmin.query(api.admin.user, { userId: owner });
		expect(found).toMatchObject({
			name: 'Hannah Okafor',
			email: 'hannah@alderandoak.com',
			superAdmin: false,
			memberships: [{ publisherId: alderOak, name: 'Alder & Oak', role: 'owner' }],
			follows: 2,
			reportsMade: 1,
			history: []
		});
		// Nothing about which brands or which promotion.
		expect(JSON.stringify(found)).not.toContain('Birch Lane');
		expect(JSON.stringify(found)).not.toContain('Oak table');

		const other = await asAdmin.query(api.admin.user, { userId: subscriber });
		expect(other).toMatchObject({ follows: 0, reportsMade: 0, memberships: [] });
	});

	test('an admin’s history is what they did, newest first', async () => {
		const { asAdmin, admin, alderOak } = await seed();
		await asAdmin.mutation(api.admin.verify, { publisherId: alderOak });
		await asAdmin.mutation(api.admin.unverify, { publisherId: alderOak });
		const found = await asAdmin.query(api.admin.user, { userId: admin });
		expect(found?.history.map((line) => [line.action, line.target])).toEqual([
			['publisher.unverified', 'Alder & Oak'],
			['publisher.verified', 'Alder & Oak']
		]);
	});

	test('a deleted account reads as not found', async () => {
		const { t, asAdmin } = await seed();
		const gone = await t.run(
			async (ctx) => (await ctx.db.query('users').collect()).find((u) => u.clerkId === 'gone')!._id
		);
		expect(await asAdmin.query(api.admin.user, { userId: gone })).toBeNull();
	});
});
