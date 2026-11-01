import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { deliver } from './deliveries';
import { maxAdminNoteLength } from './lib/adminReasons';
import { publishRevision, storeArtifact } from './promotions';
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

describe('takedown', () => {
	/** Alder & Oak's one published promotion, delivered to its follower, and that delivery. */
	async function published(ids: Awaited<ReturnType<typeof seed>>) {
		return await ids.t.run(async (ctx) => {
			const { alderOak: publisherId } = ids;
			const users = await ctx.db.query('users').collect();
			const by = (clerkId: string) => users.find((u) => u.clerkId === clerkId)!._id;
			const promotionId = await ctx.db.insert('promotions', {
				publisherId,
				title: 'Working title',
				createdBy: by('designer'),
				status: 'active',
				visibility: 'public'
			});
			const artifactId = await storeArtifact(ctx, {
				publisherId,
				html: '<h1>Oak table</h1>',
				css: 'h1{margin:0}'
			});
			const revisionId = await publishRevision(ctx, {
				promotionId,
				artifactId,
				title: 'Oak table',
				preheader: 'Solid oak',
				publishedBy: by('designer')
			});
			const campaignId = await ctx.db.insert('campaigns', {
				publisherId,
				promotionId,
				revisionId,
				createdBy: by('designer'),
				status: 'published',
				idempotencyKey: 'first',
				audience: 1,
				delivered: 1,
				startedAt: 0
			});
			const deliveryId = (await deliver(ctx, { campaignId, subscriberId: by('subscriber') }))!;
			return { promotionId, revisionId, deliveryId, publisherId };
		});
	}

	test('only a SuperAdmin can read, take down or restore a promotion', async () => {
		const ids = await seed();
		const { promotionId } = await published(ids);
		for (const caller of [ids.as('designer'), ids.as('subscriber')]) {
			expect(await errorCode(caller.query(api.admin.promotion, { promotionId }))).toBe('FORBIDDEN');
			expect(
				await errorCode(
					caller.mutation(api.admin.takeDown, { promotionId, reason: 'Impersonation' })
				)
			).toBe('FORBIDDEN');
			expect(await errorCode(caller.mutation(api.admin.restore, { promotionId }))).toBe(
				'FORBIDDEN'
			);
		}
		expect((await ids.t.run((ctx) => ctx.db.get(promotionId)))!.status).toBe('active');
	});

	test('the subscriber loses it everywhere, the records stay, and restoring brings it back', async () => {
		const ids = await seed();
		const { t, admin, as, alderOak } = ids;
		const { promotionId, deliveryId } = await published(ids);
		const subscriber = as('subscriber');
		const paginationOpts = { numItems: 20, cursor: null };
		await subscriber.mutation(api.inbox.update, { deliveryIds: [deliveryId], favorite: true });

		await admin.mutation(api.admin.takeDown, {
			promotionId,
			reason: 'Other',
			note: '  Misleading prices  '
		});

		// Unreadable, and no content comes back with the notice.
		expect(await subscriber.query(api.inbox.get, { deliveryId })).toEqual({ removed: true });
		expect(await subscriber.query(api.inbox.neighbors, { deliveryId, folder: 'inbox' })).toBeNull();
		for (const folder of ['inbox', 'unread', 'favorites'] as const) {
			const list = await subscriber.query(api.inbox.list, { folder, paginationOpts });
			expect(list.page).toEqual([]);
		}
		expect(
			(
				await subscriber.query(api.inbox.search, {
					text: 'Oak',
					folder: 'inbox',
					paginationOpts
				})
			).page
		).toEqual([]);
		expect(await subscriber.query(api.inbox.counts, {})).toEqual({
			inbox: 0,
			unread: 0,
			favorites: 0,
			archive: 0
		});
		// Someone else's delivery still reads as not theirs, taken down or not.
		expect(await as('designer').query(api.inbox.get, { deliveryId })).toBeNull();

		// It leaves the public pages too.
		const slug = 'alder-oak';
		expect(await t.query(api.brands.promotion, { slug, promotionId })).toBeNull();
		expect((await t.query(api.brands.brand, { slug }))!.emails).toEqual([]);

		// The records are kept, and it is audited with who and why.
		const kept = await t.run(async (ctx) => ({
			delivery: await ctx.db.get(deliveryId),
			promotion: await ctx.db.get(promotionId)
		}));
		expect(kept.delivery).toMatchObject({ favorite: true, hidden: false });
		expect(kept.promotion).toMatchObject({ status: 'removed', statusReason: 'Other' });
		const detail = await admin.query(api.admin.publisher, { publisherId: alderOak });
		expect(detail!.promotions[0]).toMatchObject({ title: 'Oak table', status: 'removed' });
		expect(detail!.history[0]).toMatchObject({
			actor: 'Morgan Reyes',
			action: 'promotion.removed',
			target: 'Oak table',
			reason: 'Other',
			note: 'Misleading prices'
		});
		// The admin can still look at it, to decide on restoring.
		expect(await admin.query(api.admin.promotion, { promotionId })).toMatchObject({
			title: 'Oak table',
			publisher: 'Alder & Oak',
			status: 'removed',
			statusReason: 'Other',
			delivered: 1,
			html: expect.stringContaining('Oak table')
		});

		await admin.mutation(api.admin.restore, { promotionId });

		expect(await subscriber.query(api.inbox.get, { deliveryId })).toMatchObject({
			delivery: { title: 'Oak table', favorite: true }
		});
		expect((await t.query(api.brands.brand, { slug }))!.emails).toHaveLength(1);
		expect((await t.run((ctx) => ctx.db.get(promotionId)))!.statusReason).toBeUndefined();
		const restored = await admin.query(api.admin.publisher, { publisherId: alderOak });
		expect(restored!.history.map((e) => e.action)).toEqual([
			'promotion.restored',
			'promotion.removed'
		]);
	});

	test('each action is for its own status, and a reason is checked as for suspending', async () => {
		const ids = await seed();
		const { t, admin } = ids;
		const { promotionId } = await published(ids);
		const takeDown = (reason: string, note?: string) =>
			errorCode(admin.mutation(api.admin.takeDown, { promotionId, reason, note }));
		expect(await takeDown('Because')).toBe('INVALID_REASON');
		expect(await takeDown('Other', ' ')).toBe('NOTE_REQUIRED');
		expect(await takeDown('Impersonation', 'x'.repeat(maxAdminNoteLength + 1))).toBe(
			'NOTE_TOO_LONG'
		);
		expect(await errorCode(admin.mutation(api.admin.restore, { promotionId }))).toBe(
			'WRONG_STATUS'
		);
		expect(await t.run((ctx) => ctx.db.query('auditEvents').collect())).toEqual([]);

		await admin.mutation(api.admin.takeDown, { promotionId, reason: 'Legal request' });
		expect(await takeDown('Legal request')).toBe('WRONG_STATUS');
		expect(await t.run((ctx) => ctx.db.query('auditEvents').collect())).toHaveLength(1);
	});

	test('a draft nobody has been sent can be neither read nor taken down', async () => {
		const ids = await seed();
		const promotionId = await ids.t.run(async (ctx) =>
			ctx.db.insert('promotions', {
				publisherId: ids.alderOak,
				title: 'Draft',
				createdBy: (await ctx.db.query('users').first())!._id,
				status: 'active'
			})
		);
		expect(await ids.admin.query(api.admin.promotion, { promotionId })).toBeNull();
		expect(
			await errorCode(
				ids.admin.mutation(api.admin.takeDown, { promotionId, reason: 'Impersonation' })
			)
		).toBe('NOT_FOUND');
	});

	test('a send of it is called off, and stays off until it is restored', async () => {
		const ids = await seed();
		const { t, admin, as, alderOak: publisherId } = ids;
		const { promotionId, revisionId } = await published(ids);
		const campaign = (status: 'publishing' | 'scheduled', jobStatus: 'running' | 'waiting') =>
			t.run(async (ctx) => {
				const createdBy = (await ctx.db.query('users').first())!._id;
				const campaignId = await ctx.db.insert('campaigns', {
					publisherId,
					promotionId,
					revisionId,
					createdBy,
					status,
					idempotencyKey: status,
					audience: 1,
					delivered: 0,
					startedAt: 0
				});
				await ctx.db.insert('deliveryJobs', {
					campaignId,
					status: jobStatus,
					cursor: null,
					batches: 0,
					attempts: 0,
					updatedAt: 0
				});
				return campaignId;
			});
		const going = await campaign('publishing', 'running');
		const scheduled = await campaign('scheduled', 'waiting');
		const designer = as('designer');

		await admin.mutation(api.admin.takeDown, { promotionId, reason: 'Impersonation' });

		const status = (id: Id<'campaigns'>) => t.run(async (ctx) => (await ctx.db.get(id))!.status);
		expect(await status(going)).toBe('paused');
		expect(await status(scheduled)).toBe('canceled');
		expect(await errorCode(designer.mutation(api.campaigns.resume, { campaignId: going }))).toBe(
			'PROMOTION_REMOVED'
		);

		await admin.mutation(api.admin.restore, { promotionId });

		expect(await status(going)).toBe('paused');
		expect(await status(scheduled)).toBe('canceled');
		await designer.mutation(api.campaigns.resume, { campaignId: going });
		expect(await status(going)).toBe('publishing');
		await t.finishAllScheduledFunctions(() => {});
	});
});
