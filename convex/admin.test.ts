import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, describe, expect, onTestFinished, test, vi } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { deliver } from './deliveries';
import { maxAdminNoteLength, maxReportNoteLength } from './lib/adminReasons';
import { auditGroups } from './lib/auditGroups';
import { publishRevision, storeArtifact } from './promotions';
import schema, { auditAction } from './schema';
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

describe('reverification (issue 65)', () => {
	const session = (t: Awaited<ReturnType<typeof seed>>['t'], sid?: string) =>
		t.withIdentity({
			issuer: 'clerk',
			subject: 'admin',
			tokenIdentifier: 'clerk|admin',
			...(sid === undefined ? {} : { sid })
		});
	const reverifyError = {
		code: 'REVERIFY',
		level: 'first_factor',
		afterMinutes: 10
	};
	const errorData = async (promise: Promise<unknown>) =>
		(
			(await promise.then(
				() => null,
				(e: unknown) => e
			)) as ConvexError<typeof reverifyError>
		).data;

	/** Clerk's Backend API, issuing the session a token with `claims`. */
	function stubClerk(claims: Record<string, unknown> | null) {
		const encode = (value: unknown) =>
			btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
		const fetch = vi.fn(async (_url: string, _init?: RequestInit) =>
			claims === null
				? new Response('{}', { status: 404 })
				: Response.json({ jwt: `${encode({ alg: 'RS256' })}.${encode(claims)}.signature` })
		);
		vi.stubGlobal('fetch', fetch);
		vi.stubEnv('CLERK_SECRET_KEY', 'sk_test_example');
		return fetch;
	}
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.unstubAllEnvs();
	});

	test('privileged actions need a recent confirmation for the caller’s own session', async () => {
		const { t, alderOak } = await seed();
		const suspend = (sid?: string) =>
			session(t, sid).mutation(api.admin.suspend, {
				publisherId: alderOak,
				reason: 'Other',
				note: 'x'
			});
		// No session ID, another session, and a confirmation too old are all refused.
		expect(await errorData(suspend())).toEqual(reverifyError);
		expect(await errorData(suspend('sess_elsewhere'))).toEqual(reverifyError);
		await t.run(async (ctx) => {
			const receipt = (await ctx.db
				.query('adminReverifications')
				.withIndex('by_sid', (q) => q.eq('sid', 'sess_admin'))
				.unique())!;
			await ctx.db.patch(receipt._id, { verifiedAt: Date.now() - 11 * 60_000 });
		});
		expect(await errorData(suspend('sess_admin'))).toEqual(reverifyError);

		// Clerk says the admin verified 3 minutes ago: recorded, and the action goes through.
		const fetch = stubClerk({ sub: 'admin', fva: [3, -1] });
		expect(await session(t, 'sess_admin').action(api.admin.reverify, {})).toEqual({
			verified: true
		});
		expect(fetch.mock.calls[0][0]).toBe('https://api.clerk.com/v1/sessions/sess_admin/tokens');
		expect(fetch.mock.calls[0][1]?.headers).toMatchObject({
			authorization: 'Bearer sk_test_example'
		});
		await suspend('sess_admin');
	});

	test('Clerk saying it’s been too long, or another person’s session, records nothing', async () => {
		const { t } = await seed();
		for (const claims of [
			{ sub: 'admin', fva: [11, -1] },
			{ sub: 'admin', fva: [-1, -1] },
			{ sub: 'admin' },
			{ sub: 'someone-else', fva: [0, -1] },
			null
		]) {
			stubClerk(claims);
			expect(await session(t, 'sess_new').action(api.admin.reverify, {})).toEqual({
				verified: false
			});
		}
		const receipts = await t.run((ctx) =>
			ctx.db
				.query('adminReverifications')
				.withIndex('by_sid', (q) => q.eq('sid', 'sess_new'))
				.collect()
		);
		expect(receipts).toEqual([]);
	});

	test('a second factor verified recently counts too; only SuperAdmins get a receipt', async () => {
		const { t, as } = await seed();
		stubClerk({ sub: 'admin', fva: [90, 2] });
		expect(await session(t, 'sess_new').action(api.admin.reverify, {})).toEqual({ verified: true });
		stubClerk({ sub: 'designer', fva: [0, -1] });
		expect(await errorCode(as('designer').action(api.admin.reverify, {}))).toBe('FORBIDDEN');
	});

	test('reading and routine moderation don’t ask', async () => {
		const { t } = await seed();
		const stale = session(t, 'sess_none');
		await stale.query(api.admin.publishers, {});
		await stale.query(api.admin.queue, {});
		await stale.query(api.admin.users, {});
	});
});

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

	test('a brand’s page lists every published promotion and event under its own name', async () => {
		vi.useFakeTimers({ now: 1_000_000 });
		onTestFinished(() => void vi.useRealTimers());
		const ids = await seed();
		const { t, admin, alderOak } = ids;
		const promotionIds: Id<'promotions'>[] = [];
		for (const title of ['Oak table', 'Oak chair', 'Oak shelf']) {
			vi.advanceTimersByTime(1000);
			const { promotionId, revisionId, deliveryId } = await published(ids);
			await t.run((ctx) => ctx.db.patch(revisionId, { title }));
			if (title === 'Oak chair') {
				await ids
					.as('subscriber')
					.mutation(api.inbox.report, { deliveryId, reason: 'Impersonation' });
			}
			promotionIds.push(promotionId);
		}
		const [table, chair] = promotionIds;
		await t.run(async (ctx) => {
			const { createdBy, publisherId } = (await ctx.db.get(table))!;
			await ctx.db.insert('promotions', {
				publisherId,
				title: 'Unfinished',
				createdBy,
				status: 'active'
			});
		});
		await admin.mutation(api.admin.takeDown, { promotionId: table, reason: 'Legal request' });
		await admin.mutation(api.admin.restore, { promotionId: table });
		await admin.mutation(api.admin.takeDown, { promotionId: chair, reason: 'Impersonation' });
		await admin.mutation(api.admin.suspend, { publisherId: alderOak, reason: 'Impersonation' });

		const detail = (await admin.query(api.admin.publisher, { publisherId: alderOak }))!;
		// Newest first, without the draft.
		expect(detail.promotions.map((p) => [p.title, p.status, p.reports])).toEqual([
			['Oak shelf', 'active', 0],
			['Oak chair', 'removed', 1],
			['Oak table', 'active', 0]
		]);
		expect(detail.history.map((e) => [e.action, e.target, e.actor])).toEqual([
			['publisher.suspended', 'Alder & Oak', 'Morgan Reyes'],
			['promotion.removed', 'Oak chair', 'Morgan Reyes'],
			['promotion.restored', 'Oak table', 'Morgan Reyes'],
			['promotion.removed', 'Oak table', 'Morgan Reyes']
		]);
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
			archive: 0,
			deleted: 0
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

	test('the publisher sees it taken down with the reason, and can only look at it', async () => {
		const ids = await seed();
		const { admin, as, alderOak: publisherId } = ids;
		const { promotionId } = await published(ids);
		const designer = as('designer');

		await admin.mutation(api.admin.takeDown, {
			promotionId,
			reason: 'Other',
			note: 'For admins only'
		});

		const [row] = await designer.query(api.studio.promotions, { publisherId });
		expect(row).toMatchObject({ status: 'removed', removedReason: 'Other', delivered: 1 });
		expect(JSON.stringify(row)).not.toContain('For admins only');
		expect(await designer.query(api.studio.published, { promotionId })).toMatchObject({
			title: 'Oak table'
		});
		expect(
			await errorCode(
				designer.mutation(api.promotions.setVisibility, {
					promotionId,
					visibility: 'subscribers'
				})
			)
		).toBe('PROMOTION_REMOVED');

		await admin.mutation(api.admin.restore, { promotionId });

		const [restored] = await designer.query(api.studio.promotions, { publisherId });
		expect(restored.status).toBe('published');
		expect(restored.removedReason).toBeUndefined();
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

describe('reports', () => {
	/** Alder & Oak's promotion, delivered to `subscriber` and `second`, and their deliveries. */
	async function delivered(ids: Awaited<ReturnType<typeof seed>>) {
		return await ids.t.run(async (ctx) => {
			const publisherId = ids.alderOak;
			const designer = (await ctx.db.query('users').first())!._id;
			const second = await ctx.db.insert('users', {
				tokenIdentifier: 'clerk|second',
				clerkId: 'second'
			});
			const subscriber = (await ctx.db
				.query('users')
				.withIndex('by_clerk_id', (q) => q.eq('clerkId', 'subscriber'))
				.unique())!._id;
			await ctx.db.insert('subscriptions', {
				subscriberId: second,
				publisherId,
				consentedAt: 0,
				source: 'seed'
			});
			const promotionId = await ctx.db.insert('promotions', {
				publisherId,
				title: 'Oak table',
				createdBy: designer,
				status: 'active'
			});
			const artifactId = await storeArtifact(ctx, { publisherId, html: '<p>Oak</p>', css: '' });
			const revisionId = await publishRevision(ctx, {
				promotionId,
				artifactId,
				title: 'Oak table',
				preheader: '',
				publishedBy: designer
			});
			const campaignId = await ctx.db.insert('campaigns', {
				publisherId,
				promotionId,
				revisionId,
				createdBy: designer,
				status: 'published',
				idempotencyKey: 'reports',
				audience: 2,
				delivered: 2,
				startedAt: 0
			});
			return {
				promotionId,
				first: (await deliver(ctx, { campaignId, subscriberId: subscriber }))!,
				second: (await deliver(ctx, { campaignId, subscriberId: second }))!
			};
		});
	}

	test('a subscriber reports what they received; the admin sees counts, never who', async () => {
		const ids = await seed();
		const { as, admin, alderOak } = ids;
		const { promotionId, first, second } = await delivered(ids);
		const subscriber = as('subscriber');
		expect(await admin.query(api.admin.queue, {})).toEqual([]);

		await subscriber.mutation(api.inbox.report, {
			deliveryId: first,
			reason: 'Impersonation',
			note: '  Not the real shop  '
		});
		// Reporting again changes nothing: the count is of people.
		await subscriber.mutation(api.inbox.report, { deliveryId: first, reason: 'Other' });
		expect(await subscriber.query(api.inbox.get, { deliveryId: first })).toMatchObject({
			reported: true
		});
		expect(await as('second').query(api.inbox.get, { deliveryId: second })).toMatchObject({
			reported: false
		});
		await as('second').mutation(api.inbox.report, {
			deliveryId: second,
			reason: 'Scam or misleading'
		});

		const stored = await ids.t.run((ctx) => ctx.db.query('promotionReports').collect());
		expect(stored.map((r) => r.reason)).toEqual(['Impersonation', 'Scam or misleading']);
		expect(stored[0].note).toBe('Not the real shop');

		const rows = await admin.query(api.admin.queue, {});
		expect(rows).toEqual([
			expect.objectContaining({
				kind: 'reported',
				promotionId,
				title: 'Oak table',
				publisher: 'Alder & Oak',
				why: ['2 reports: Impersonation (1), Scam or misleading (1)']
			})
		]);
		expect(JSON.stringify(rows)).not.toContain('reporterId');
		// What they wrote is for Unicorn Email's moderators (design 38).
		expect(rows[0].notes).toEqual(['Not the real shop']);
		expect((await admin.query(api.admin.promotion, { promotionId }))!.reports).toBe(2);
		expect(
			(await admin.query(api.admin.publisher, { publisherId: alderOak }))!.promotions[0].reports
		).toBe(2);

		// Taking it down keeps the reports and the counts, and settles it in the queue.
		await admin.mutation(api.admin.takeDown, { promotionId, reason: 'Impersonation' });
		expect(await admin.query(api.admin.queue, {})).toEqual([]);
		expect((await admin.query(api.admin.promotion, { promotionId }))!.reports).toBe(2);
	});

	test('Keep settles the reports so far; a new one brings it back, and Undo reopens it', async () => {
		const ids = await seed();
		const { as, admin } = ids;
		const { promotionId, first, second } = await delivered(ids);
		await as('subscriber').mutation(api.inbox.report, {
			deliveryId: first,
			reason: 'Impersonation'
		});
		await admin.mutation(api.admin.keep, { promotionId });
		expect(await admin.query(api.admin.queue, {})).toEqual([]);

		await as('second').mutation(api.inbox.report, {
			deliveryId: second,
			reason: 'Scam or misleading'
		});
		expect((await admin.query(api.admin.queue, {})).map((item) => item.why)).toEqual([
			['1 report: Scam or misleading (1)']
		]);
		await admin.mutation(api.admin.keep, { promotionId });
		await admin.mutation(api.admin.undoKeep, { promotionId });
		expect((await admin.query(api.admin.queue, {})).map((item) => item.why)).toEqual([
			['1 report: Scam or misleading (1)']
		]);
		const actions = await ids.t.run(async (ctx) =>
			(await ctx.db.query('auditEvents').collect()).map((event) => event.action)
		);
		expect(actions).toEqual(['promotion.kept', 'promotion.kept', 'promotion.reopened']);
	});

	test('a promotion published with warnings is flagged until kept', async () => {
		const ids = await seed();
		const { admin } = ids;
		const { promotionId } = await delivered(ids);
		await ids.t.run(async (ctx) => {
			const campaign = (await ctx.db.query('campaigns').first())!;
			await ctx.db.patch(campaign._id, {
				warnings: ['2 images have no alt text'],
				flagged: true
			});
		});
		expect(await admin.query(api.admin.queue, {})).toEqual([
			expect.objectContaining({
				kind: 'flagged',
				promotionId,
				why: ['2 images have no alt text']
			})
		]);
		await admin.mutation(api.admin.keep, { promotionId });
		expect(await admin.query(api.admin.queue, {})).toEqual([]);
	});

	test('a report needs a listed reason and a short note, on your own promotion', async () => {
		const ids = await seed();
		const { t, as, admin } = ids;
		const { promotionId, first } = await delivered(ids);
		const subscriber = as('subscriber');
		const report = (reason: string, note?: string) =>
			errorCode(subscriber.mutation(api.inbox.report, { deliveryId: first, reason, note }));
		expect(await report('Because')).toBe('INVALID_REASON');
		// For admins only, not a choice a subscriber is offered.
		expect(await report('Legal request')).toBe('INVALID_REASON');
		expect(await report('Other', 'x'.repeat(maxReportNoteLength + 1))).toBe('NOTE_TOO_LONG');
		// Someone else's delivery reads as one that doesn't exist.
		expect(
			await errorCode(
				as('designer').mutation(api.inbox.report, {
					deliveryId: first,
					reason: 'Impersonation'
				})
			)
		).toBe('NOT_FOUND');
		expect(
			await errorCode(t.mutation(api.inbox.report, { deliveryId: first, reason: 'Other' }))
		).toBe('UNAUTHENTICATED');
		// A taken-down promotion can't be reported; one they deleted still can.
		await admin.mutation(api.admin.takeDown, { promotionId, reason: 'Impersonation' });
		expect(await report('Impersonation')).toBe('NOT_FOUND');
		await admin.mutation(api.admin.restore, { promotionId });
		await subscriber.mutation(api.inbox.update, { deliveryIds: [first], hidden: true });
		expect(await t.run((ctx) => ctx.db.query('promotionReports').collect())).toEqual([]);
		await subscriber.mutation(api.inbox.report, { deliveryId: first, reason: 'Impersonation' });
		expect(await t.run((ctx) => ctx.db.query('promotionReports').collect())).toHaveLength(1);
	});

	test("a test send can't be reported", async () => {
		const ids = await seed();
		const { first } = await delivered(ids);
		await ids.t.run((ctx) => ctx.db.patch(first, { test: true }));
		expect(
			await errorCode(
				ids
					.as('subscriber')
					.mutation(api.inbox.report, { deliveryId: first, reason: 'Impersonation' })
			)
		).toBe('NOT_FOUND');
	});

	test('only a SuperAdmin can read the queue or decide', async () => {
		const ids = await seed();
		const { t, as } = ids;
		const { promotionId } = await delivered(ids);
		for (const caller of [as('designer'), as('subscriber')]) {
			expect(await errorCode(caller.query(api.admin.queue, {}))).toBe('FORBIDDEN');
			expect(await errorCode(caller.mutation(api.admin.keep, { promotionId }))).toBe('FORBIDDEN');
		}
		expect(await errorCode(t.query(api.admin.queue, {}))).toBe('UNAUTHENTICATED');
	});
});

describe('audit log', () => {
	const paginationOpts = { numItems: 2, cursor: null };

	test('only a SuperAdmin can read it', async () => {
		const { t, as } = await seed();
		for (const caller of [as('designer'), as('subscriber')]) {
			expect(await errorCode(caller.query(api.admin.auditLog, { paginationOpts }))).toBe(
				'FORBIDDEN'
			);
		}
		expect(await errorCode(t.query(api.admin.auditLog, { paginationOpts }))).toBe(
			'UNAUTHENTICATED'
		);
	});

	test('shows who did what to what, newest first, a page at a time', async () => {
		const { admin, alderOak, birchLane } = await seed();
		await admin.mutation(api.admin.approve, { publisherId: birchLane });
		await admin.mutation(api.admin.suspend, { publisherId: alderOak, reason: 'Impersonation' });
		await admin.mutation(api.admin.reinstate, { publisherId: alderOak });

		const first = await admin.query(api.admin.auditLog, { paginationOpts });
		expect(first.page.map((e) => [e.actor, e.action, e.target, e.reason])).toEqual([
			['Morgan Reyes', 'publisher.reinstated', 'Alder & Oak', undefined],
			['Morgan Reyes', 'publisher.suspended', 'Alder & Oak', 'Impersonation']
		]);
		expect(first.page[0]._creationTime).toEqual(expect.any(Number));
		expect(first.isDone).toBe(false);

		const second = await admin.query(api.admin.auditLog, {
			paginationOpts: { numItems: 2, cursor: first.continueCursor }
		});
		expect(second.page.map((e) => [e.action, e.target])).toEqual([
			['publisher.approved', 'Birch Lane']
		]);
		expect(second.isDone).toBe(true);
	});

	test('narrows to a group of actions and to those since a time (issue 65)', async () => {
		const { t, admin, alderOak, birchLane } = await seed();
		await admin.mutation(api.admin.approve, { publisherId: birchLane });
		await admin.mutation(api.admin.verify, { publisherId: alderOak });
		await admin.mutation(api.admin.suspend, { publisherId: alderOak, reason: 'Impersonation' });
		const all = { numItems: 10, cursor: null };

		const verification = await admin.query(api.admin.auditLog, {
			paginationOpts: all,
			group: 'verification'
		});
		expect(verification.page.map((e) => e.action)).toEqual(['publisher.verified']);
		const publishers = await admin.query(api.admin.auditLog, {
			paginationOpts: all,
			group: 'publishers'
		});
		expect(publishers.page.map((e) => e.action)).toEqual([
			'publisher.suspended',
			'publisher.approved'
		]);

		const times = await t.run(async (ctx) =>
			(await ctx.db.query('auditEvents').collect()).map((e) => e._creationTime)
		);
		const recent = await admin.query(api.admin.auditLog, {
			paginationOpts: all,
			since: times[1]
		});
		expect(recent.page.map((e) => e.action)).toEqual(['publisher.suspended', 'publisher.verified']);
	});

	test('every action belongs to exactly one filter group', () => {
		const grouped = Object.values(auditGroups).flat();
		expect(new Set(grouped).size).toBe(grouped.length);
		expect([...grouped].sort()).toEqual(auditAction.members.map((m) => m.value).sort());
	});

	test('Export gives the filtered lines, without more than it may', async () => {
		const { as, admin, alderOak, birchLane } = await seed();
		expect(await errorCode(as('designer').query(api.admin.auditExport, {}))).toBe('FORBIDDEN');
		await admin.mutation(api.admin.approve, { publisherId: birchLane });
		await admin.mutation(api.admin.suspend, {
			publisherId: alderOak,
			reason: 'Other',
			note: 'Mail me at someone@example.com'
		});
		const all = await admin.query(api.admin.auditExport, {});
		expect(all.more).toBe(false);
		expect(all.lines.map((e) => [e.action, e.target])).toEqual([
			['publisher.suspended', 'Alder & Oak'],
			['publisher.approved', 'Birch Lane']
		]);
		expect(JSON.stringify(all)).not.toContain('someone@example.com');
		const sends = await admin.query(api.admin.auditExport, { group: 'sends' });
		expect(sends).toEqual({ lines: [], more: false });
	});

	test('a promotion action names the promotion by its published title', async () => {
		const ids = await seed();
		const { promotionId } = await ids.t.run(async (ctx) => {
			const designer = (await ctx.db.query('users').first())!._id;
			const promotionId = await ctx.db.insert('promotions', {
				publisherId: ids.alderOak,
				title: 'Working title',
				createdBy: designer,
				status: 'active'
			});
			const artifactId = await storeArtifact(ctx, {
				publisherId: ids.alderOak,
				html: '<p>Oak</p>',
				css: ''
			});
			await publishRevision(ctx, {
				promotionId,
				artifactId,
				title: 'Oak table',
				preheader: '',
				publishedBy: designer
			});
			return { promotionId };
		});
		await ids.admin.mutation(api.admin.takeDown, { promotionId, reason: 'Legal request' });
		const { page } = await ids.admin.query(api.admin.auditLog, { paginationOpts });
		expect(page[0]).toMatchObject({ action: 'promotion.removed', target: 'Oak table' });
	});

	test('sensitive details are left out, in both logs, and the stored note is kept', async () => {
		const { t, admin, alderOak } = await seed();
		const note = 'Complaint from jo@example.com, phone 555 010 9999';
		// An admin with an email and no name reads as "An admin".
		await t.run(async (ctx) => {
			const morgan = (await ctx.db
				.query('users')
				.withIndex('by_clerk_id', (q) => q.eq('clerkId', 'admin'))
				.unique())!;
			await ctx.db.patch(morgan._id, { name: undefined, email: 'morgan@example.com' });
		});
		await admin.mutation(api.admin.suspend, { publisherId: alderOak, reason: 'Other', note });

		const { page } = await admin.query(api.admin.auditLog, { paginationOpts });
		const { history } = (await admin.query(api.admin.publisher, { publisherId: alderOak }))!;
		for (const line of [page[0], history[0]]) {
			expect(line.actor).toBe('An admin');
			expect(line.note).toBe('Complaint from [redacted], phone [redacted]');
			expect(Object.keys(line)).not.toContain('actorId');
			expect(JSON.stringify(line)).not.toContain('example.com');
		}
		const [stored] = await t.run((ctx) => ctx.db.query('auditEvents').collect());
		expect(stored.note).toBe(note);
	});
});
