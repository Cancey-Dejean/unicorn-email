import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { maxAdminNoteLength } from './lib/adminReasons';
import schema from './schema';
import { modules } from './test.setup';

/**
 * A SuperAdmin, Alder & Oak (approved, with its designer and one follower) and Birch Lane, an
 * application waiting for approval.
 */
async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string, name?: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId, name });
		const admin = await user('admin', 'Morgan Reyes');
		const designer = await user('designer');
		const subscriber = await user('subscriber');
		await ctx.db.insert('platformRoles', { userId: admin, role: 'superadmin' });
		const publisher = (
			name: string,
			slug: string,
			status: 'pending' | 'approved',
			createdBy: Id<'users'>
		) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status,
				category: 'Home',
				description: `${name} publishes things.`,
				createdBy
			});
		const alderOak = await publisher('Alder & Oak', 'alder-oak', 'approved', designer);
		const birchLane = await publisher('Birch Lane', 'birch-lane', 'pending', subscriber);
		await ctx.db.insert('publisherMemberships', {
			publisherId: alderOak,
			userId: designer,
			role: 'owner'
		});
		await ctx.db.insert('subscriptions', {
			subscriberId: subscriber,
			publisherId: alderOak,
			consentedAt: 0,
			source: 'seed'
		});
		return { alderOak, birchLane };
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	return { t, as, admin: as('admin'), ...ids };
}

/** The `code` of the error `promise` rejects with. */
async function errorCode(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string }>).data.code;
}

describe('access', () => {
	test('only a SuperAdmin can list, read or act on publishers', async () => {
		const { t, as, alderOak, birchLane } = await seed();
		for (const caller of [as('designer'), as('subscriber')]) {
			expect(await errorCode(caller.query(api.admin.publishers, {}))).toBe('FORBIDDEN');
			expect(await errorCode(caller.query(api.admin.publisher, { publisherId: alderOak }))).toBe(
				'FORBIDDEN'
			);
			expect(await errorCode(caller.mutation(api.admin.approve, { publisherId: birchLane }))).toBe(
				'FORBIDDEN'
			);
			expect(
				await errorCode(
					caller.mutation(api.admin.suspend, { publisherId: alderOak, reason: 'Impersonation' })
				)
			).toBe('FORBIDDEN');
			expect(await errorCode(caller.mutation(api.admin.reinstate, { publisherId: alderOak }))).toBe(
				'FORBIDDEN'
			);
		}
		expect(await errorCode(t.query(api.admin.publishers, {}))).toBe('UNAUTHENTICATED');
		const statuses = await t.run(async (ctx) => [
			(await ctx.db.get(alderOak))!.status,
			(await ctx.db.get(birchLane))!.status
		]);
		expect(statuses).toEqual(['approved', 'pending']);
		expect(await t.run((ctx) => ctx.db.query('auditEvents').collect())).toEqual([]);
	});
});

describe('publishers', () => {
	test('lists waiting publishers first', async () => {
		const { admin } = await seed();
		expect((await admin.query(api.admin.publishers, {})).map((p) => [p.name, p.status])).toEqual([
			['Birch Lane', 'pending'],
			['Alder & Oak', 'approved']
		]);
	});

	test('shows a publisher with its followers, published promotions and history', async () => {
		const { admin, alderOak } = await seed();
		await admin.mutation(api.admin.suspend, {
			publisherId: alderOak,
			reason: 'Other',
			note: '  Copies another shop  '
		});
		const detail = await admin.query(api.admin.publisher, { publisherId: alderOak });
		expect(detail).toMatchObject({
			name: 'Alder & Oak',
			status: 'suspended',
			statusReason: 'Other',
			followers: 1,
			promotions: [],
			history: [
				{
					actor: 'Morgan Reyes',
					action: 'publisher.suspended',
					reason: 'Other',
					note: 'Copies another shop'
				}
			]
		});
	});
});

describe('actions', () => {
	test('approve, suspend and reinstate each write one audit event', async () => {
		const { t, admin, birchLane } = await seed();
		await admin.mutation(api.admin.approve, { publisherId: birchLane });
		await admin.mutation(api.admin.suspend, {
			publisherId: birchLane,
			reason: 'Spam or misleading'
		});
		await admin.mutation(api.admin.reinstate, { publisherId: birchLane });

		const { publisher, events } = await t.run(async (ctx) => ({
			publisher: (await ctx.db.get(birchLane))!,
			events: await ctx.db.query('auditEvents').collect()
		}));
		expect(publisher.status).toBe('approved');
		expect(publisher.statusReason).toBeUndefined();
		expect(publisher.statusChangedAt).toEqual(expect.any(Number));
		expect(events.map(({ action, reason }) => ({ action, reason }))).toEqual([
			{ action: 'publisher.approved', reason: undefined },
			{ action: 'publisher.suspended', reason: 'Spam or misleading' },
			{ action: 'publisher.reinstated', reason: undefined }
		]);
		expect(new Set(events.map((e) => e.publisherId))).toEqual(new Set([birchLane]));
	});

	test('each action is for its own status', async () => {
		const { t, admin, alderOak, birchLane } = await seed();
		expect(await errorCode(admin.mutation(api.admin.approve, { publisherId: alderOak }))).toBe(
			'WRONG_STATUS'
		);
		expect(await errorCode(admin.mutation(api.admin.reinstate, { publisherId: alderOak }))).toBe(
			'WRONG_STATUS'
		);
		expect(
			await errorCode(
				admin.mutation(api.admin.suspend, { publisherId: birchLane, reason: 'Impersonation' })
			)
		).toBe('WRONG_STATUS');
		await admin.mutation(api.admin.approve, { publisherId: birchLane });
		expect(await errorCode(admin.mutation(api.admin.approve, { publisherId: birchLane }))).toBe(
			'WRONG_STATUS'
		);
		expect(await t.run((ctx) => ctx.db.query('auditEvents').collect())).toHaveLength(1);
	});

	test('suspending needs a reason from the list, and a note for Other', async () => {
		const { t, admin, alderOak } = await seed();
		const suspend = (reason: string, note?: string) =>
			errorCode(admin.mutation(api.admin.suspend, { publisherId: alderOak, reason, note }));
		expect(await suspend('Because')).toBe('INVALID_REASON');
		expect(await suspend('Other')).toBe('NOTE_REQUIRED');
		expect(await suspend('Other', '   ')).toBe('NOTE_REQUIRED');
		expect(await suspend('Impersonation', 'x'.repeat(maxAdminNoteLength + 1))).toBe(
			'NOTE_TOO_LONG'
		);
		expect((await t.run((ctx) => ctx.db.get(alderOak)))!.status).toBe('approved');
		expect(await t.run((ctx) => ctx.db.query('auditEvents').collect())).toEqual([]);
	});

	test('a suspended publisher keeps its followers and can no longer be followed', async () => {
		const { t, as, admin, alderOak } = await seed();
		await t.run((ctx) =>
			ctx.db.insert('users', { tokenIdentifier: 'clerk|newcomer', clerkId: 'newcomer' })
		);
		await admin.mutation(api.admin.suspend, { publisherId: alderOak, reason: 'Legal request' });
		expect((await admin.query(api.admin.publisher, { publisherId: alderOak }))!.followers).toBe(1);
		expect(
			await errorCode(
				as('newcomer').mutation(api.subscriptions.follow, {
					publisherId: alderOak,
					source: 'discover'
				})
			)
		).toBe('NOT_FOUND');
	});
});
