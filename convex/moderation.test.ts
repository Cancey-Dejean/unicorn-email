import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import { linkWindowNow } from './lib/contentLinkWindow';
import { caseLifetimeMs, goesToBrand, maxCaseReplyLength } from './lib/reportRouting';
import schema from './schema';
import { modules } from './test.setup';

// Moderators (design 38): where a report goes, what a brand can do with its case, and what a Site
// Moderator may see and decide.

beforeEach(() => {
	// Cases schedule an email and an escalation, which only run when a test runs them.
	vi.useFakeTimers();
	vi.setSystemTime(Date.UTC(2026, 9, 10, 9, 30));
});
afterEach(() => {
	vi.useRealTimers();
});

type Setup = { verified?: boolean; delivered?: number };

async function seed({ verified = true, delivered = 40 }: Setup = {}) {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string, name = clerkId) =>
			ctx.db.insert('users', {
				tokenIdentifier: `clerk|${clerkId}`,
				clerkId,
				name,
				email: `${clerkId}@example.com`
			});
		const admin = await user('admin', 'Morgan Reyes');
		const siteMod = await user('site-mod', 'Riley Chen');
		const otherMod = await user('other-mod', 'Priya Nair');
		await ctx.db.insert('platformRoles', { userId: admin, role: 'superadmin' });
		await ctx.db.insert('platformRoles', { userId: siteMod, role: 'moderator' });
		await ctx.db.insert('platformRoles', { userId: otherMod, role: 'moderator' });
		const owner = await user('owner', 'Sam Okafor');
		const brandAdmin = await user('brand-admin');
		const brandMod = await user('brand-mod', 'Ines Okafor');
		const designer = await user('designer');
		const outsider = await user('outsider');
		const publisher = (name: string, slug: string) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Furniture.',
				createdBy: owner,
				verifiedAt: verified ? 1 : undefined
			});
		const publisherId = await publisher('Alder & Oak', 'alder-oak');
		const otherId = await publisher('Birch Lane', 'birch-lane');
		const member = (
			userId: Id<'users'>,
			role: Doc<'publisherMemberships'>['role'],
			of = publisherId
		) => ctx.db.insert('publisherMemberships', { publisherId: of, userId, role });
		await member(owner, 'owner');
		await member(brandAdmin, 'publisher_admin');
		await member(brandMod, 'moderator');
		await member(designer, 'designer');
		await member(outsider, 'owner', otherId);

		const artifactId = await ctx.db.insert('renderArtifacts', {
			publisherId,
			html: '<p>Oak table</p>',
			css: '',
			contentHash: 'hash',
			byteSize: 10
		});
		const promotionId = await ctx.db.insert('promotions', {
			publisherId,
			title: 'Draft title',
			createdBy: owner,
			status: 'active'
		});
		const revisionId = await ctx.db.insert('publicationRevisions', {
			promotionId,
			publisherId,
			number: 1,
			title: 'Oak table',
			preheader: '',
			artifactId,
			publishedBy: owner,
			publishedAt: Date.now()
		});
		await ctx.db.patch(promotionId, { currentRevisionId: revisionId });
		const campaignId = await ctx.db.insert('campaigns', {
			publisherId,
			promotionId,
			revisionId,
			createdBy: owner,
			status: 'published',
			idempotencyKey: 'key',
			audience: delivered,
			delivered,
			startedAt: Date.now()
		});
		const readers = [];
		for (let i = 0; i < 9; i++) {
			const subscriberId = await user(`reader-${i}`, `Reader ${i}`);
			readers.push(
				await ctx.db.insert('inboxDeliveries', {
					subscriberId,
					publisherId,
					promotionId,
					campaignId,
					revisionId,
					publisherName: 'Alder & Oak',
					title: 'Oak table',
					preheader: '',
					searchText: 'oak table',
					receivedAt: Date.now(),
					read: false,
					favorite: false,
					archived: false,
					hidden: false
				} as never)
			);
		}
		for (const person of await ctx.db.query('users').collect()) {
			await ctx.db.insert('adminReverifications', {
				userId: person._id,
				sid: `sess_${person.clerkId}`,
				verifiedAt: Date.now()
			});
		}
		return {
			publisherId,
			otherId,
			promotionId,
			revisionId,
			campaignId,
			readers,
			siteMod,
			designer
		};
	});
	const as = (clerkId: string) =>
		t.withIdentity({
			issuer: 'clerk',
			subject: clerkId,
			tokenIdentifier: `clerk|${clerkId}`,
			sid: `sess_${clerkId}`
		});
	const report = (reader: number, reason = 'Wrong price or offer', note?: string) =>
		as(`reader-${reader}`).mutation(api.inbox.report, {
			deliveryId: ids.readers[reader],
			reason,
			note
		});
	const cases = () => as('brand-mod').query(api.moderation.cases, { publisherId: ids.publisherId });
	const queue = (who = 'site-mod') => as(who).query(api.admin.queue, {});
	const waiting = (who: string) =>
		as(who).query(api.moderation.waiting, { publisherId: ids.publisherId });
	/** Confirmed again, once the clock has moved on. */
	const confirm = () =>
		t.run(async (ctx) => {
			for (const row of await ctx.db.query('adminReverifications').collect()) {
				await ctx.db.patch(row._id, { verifiedAt: Date.now() });
			}
		});
	return { t, as, report, cases, queue, waiting, confirm, ...ids };
}

async function errorCode(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string }>).data.code;
}

describe('where a report goes', () => {
	test('only minor reasons, for a verified, active brand whose promotion reached ten people', () => {
		const minor = {
			reason: 'Wrong price or offer',
			verified: true,
			active: true,
			delivered: 10
		};
		expect(goesToBrand(minor)).toBe(true);
		expect(goesToBrand({ ...minor, reason: 'Broken or hard to read' })).toBe(true);
		expect(goesToBrand({ ...minor, reason: 'Not what I followed for' })).toBe(true);
		for (const reason of ['Scam or misleading', 'Harmful or unsafe content', 'Impersonation']) {
			expect(goesToBrand({ ...minor, reason })).toBe(false);
		}
		expect(goesToBrand({ ...minor, reason: 'Other' })).toBe(false);
		expect(goesToBrand({ ...minor, verified: false })).toBe(false);
		expect(goesToBrand({ ...minor, active: false })).toBe(false);
		expect(goesToBrand({ ...minor, delivered: 9 })).toBe(false);
	});

	test('a minor one opens a case, which later ones join, and the site doesn’t see it', async () => {
		const { t, report, cases, queue, waiting } = await seed();
		await report(0, 'Wrong price or offer', 'It says $900, I was charged $1,100');
		await report(1);
		await report(2, 'Broken or hard to read');
		const [found, ...others] = await cases();
		expect(others).toEqual([]);
		expect(found).toMatchObject({
			title: 'Oak table',
			status: 'open',
			reasons: [
				{ reason: 'Wrong price or offer', count: 2 },
				{ reason: 'Broken or hard to read', count: 1 }
			]
		});
		expect(await queue()).toEqual([]);
		expect(await queue('admin')).toEqual([]);
		expect(await waiting('brand-mod')).toBe(1);
		// One email, when it opened.
		const scheduled = await t.run((ctx) => ctx.db.system.query('_scheduled_functions').collect());
		expect(scheduled.map((s) => s.name).sort()).toEqual([
			'moderation:escalateOverdue',
			'moderationEmails:sendCaseOpened'
		]);
	});

	test('the brand is never told who, what they wrote, or more than the day', async () => {
		const { report, cases } = await seed();
		await report(0, 'Wrong price or offer', 'It says $900');
		const [found] = await cases();
		const sent = JSON.stringify(found);
		for (const secret of ['Reader 0', 'reader-0', '$900', 'reporterId', 'note']) {
			expect(sent).not.toContain(secret);
		}
		expect(found.events).toEqual([
			{
				kind: 'reports',
				at: Date.UTC(2026, 9, 10),
				reason: 'Wrong price or offer',
				count: 1
			}
		]);
	});

	test('a serious one goes to the site while the brand has a case, and the brand isn’t told', async () => {
		const { report, cases, queue } = await seed();
		await report(0);
		await report(1, 'Scam or misleading', 'Mail me at someone@example.com');
		expect((await queue()).map((item) => item.why)).toEqual([['1 report: Scam or misleading (1)']]);
		// The site reads what they wrote, less the address.
		expect((await queue())[0].notes?.[0]).toContain('Mail me at');
		expect((await queue())[0].notes?.[0]).not.toContain('someone@example.com');
		expect((await cases())[0].reasons).toEqual([{ reason: 'Wrong price or offer', count: 1 }]);
	});

	test.each([{ verified: false }, { delivered: 9 }])('%o goes to the site', async (setup) => {
		const { report, cases, queue } = await seed(setup);
		await report(0);
		expect(await cases()).toEqual([]);
		expect(await queue()).toHaveLength(1);
	});
});

describe('answering a case', () => {
	test('the owner, admins and moderators can; designers, strangers and the site can’t', async () => {
		const { as, report, cases, waiting, publisherId } = await seed();
		await report(0);
		const [{ _id: caseId }] = await cases();
		for (const who of ['designer', 'outsider', 'site-mod', 'admin', 'reader-0']) {
			const person = as(who);
			const refused = [
				person.query(api.moderation.cases, { publisherId }),
				person.mutation(api.moderation.close, { caseId, reply: 'Done' }),
				person.mutation(api.moderation.escalate, { caseId, message: 'Help' })
			];
			for (const call of refused) expect(await errorCode(call)).toBe('FORBIDDEN');
		}
		// A designer's rail asks too, and is told nothing.
		expect(await waiting('designer')).toBe(0);
		for (const who of ['owner', 'brand-admin', 'brand-mod']) {
			expect(await as(who).query(api.moderation.cases, { publisherId })).toHaveLength(1);
			expect(await waiting(who)).toBe(1);
		}
		await as('brand-admin').mutation(api.moderation.close, { caseId, reply: ' Price fixed. ' });
		const [closed] = await cases();
		expect(closed).toMatchObject({ status: 'closed' });
		expect(closed.events.at(-1)).toMatchObject({
			kind: 'closed',
			by: 'brand-admin',
			reply: 'Price fixed.'
		});
		expect(await waiting('owner')).toBe(0);
	});

	test('it needs a reply that fits, and an open case', async () => {
		const { as, report, cases } = await seed();
		await report(0);
		const [{ _id: caseId }] = await cases();
		const close = (reply: string) =>
			as('brand-mod').mutation(api.moderation.close, { caseId, reply });
		expect(await errorCode(close('  '))).toBe('REPLY_REQUIRED');
		expect(await errorCode(close('x'.repeat(maxCaseReplyLength + 1)))).toBe('REPLY_TOO_LONG');
		await close('Fixed');
		expect(await errorCode(close('Again'))).toBe('WRONG_STATUS');
		expect(
			await errorCode(as('owner').mutation(api.moderation.escalate, { caseId, message: 'Help' }))
		).toBe('WRONG_STATUS');
	});

	test('sent on, the site sees it with what the brand wrote', async () => {
		const { as, report, cases, queue } = await seed();
		await report(0);
		const [{ _id: caseId }] = await cases();
		await as('brand-mod').mutation(api.moderation.escalate, { caseId, message: 'Not our price' });
		expect(await queue()).toMatchObject([
			{
				kind: 'reported',
				why: ['1 report: Wrong price or offer (1)'],
				fromBrand: {
					why: 'The brand sent it to you',
					wrote: { text: 'Not our price', by: 'Ines Okafor' }
				}
			}
		]);
		// A later one joins it there.
		await report(1);
		expect((await queue())[0].why).toEqual(['2 reports: Wrong price or offer (2)']);
	});

	test('left open for three days, it goes to the site by itself', async () => {
		const { t, report, cases, queue } = await seed();
		await report(0);
		const [{ _id: caseId, dueDay }] = await cases();
		const dueAt = Date.now() + caseLifetimeMs;
		expect(dueDay).toBe(Date.UTC(2026, 9, 13));
		vi.setSystemTime(dueAt);
		await t.mutation(internal.moderation.escalateOverdue, { caseId });
		expect((await cases())[0].status).toBe('escalated');
		expect((await queue())[0].fromBrand?.why).toBe('Nobody at the brand closed it in 3 days');
	});

	test('closed just before that, it stays closed', async () => {
		const { t, as, report, cases, queue } = await seed();
		await report(0);
		const [{ _id: caseId }] = await cases();
		const dueAt = Date.now() + caseLifetimeMs;
		vi.setSystemTime(dueAt - 1);
		await as('brand-mod').mutation(api.moderation.close, { caseId, reply: 'Fixed' });
		vi.setSystemTime(dueAt);
		await t.mutation(internal.moderation.escalateOverdue, { caseId });
		expect((await cases())[0].status).toBe('closed');
		expect(await queue()).toEqual([]);
	});

	test('three more readers after closing send it on, two don’t', async () => {
		const { as, report, cases, queue } = await seed();
		await report(0);
		await report(1);
		await report(2);
		await as('brand-mod').mutation(api.moderation.close, {
			caseId: (await cases())[0]._id,
			reply: 'The price is per table.'
		});
		await report(3);
		await report(4);
		expect((await cases())[0].status).toBe('closed');
		expect(await queue()).toEqual([]);
		await report(5);
		expect((await cases())[0].status).toBe('escalated');
		expect((await queue())[0].fromBrand).toMatchObject({
			why: 'The brand closed it, then 3 more readers reported it',
			wrote: { text: 'The price is per table.' }
		});
	});

	test('the email goes to those who can answer it, and not once it’s closed', async () => {
		const { t, as, report, cases } = await seed();
		await report(0, 'Wrong price or offer', 'It says $900');
		const [{ _id: caseId }] = await cases();
		const email = await t.query(internal.moderation.forEmail, { caseId });
		expect(email).toMatchObject({
			brand: 'Alder & Oak',
			title: 'Oak table',
			reason: 'Wrong price or offer'
		});
		expect(email!.to.map((p) => p.email).sort()).toEqual([
			'brand-admin@example.com',
			'brand-mod@example.com',
			'owner@example.com'
		]);
		await as('brand-mod').mutation(api.moderation.close, { caseId, reply: 'Fixed' });
		expect(await t.query(internal.moderation.forEmail, { caseId })).toBeNull();
	});

	test('a deleted account’s reply stays, without a name', async () => {
		const { t, as, report, cases, publisherId } = await seed();
		await report(0);
		await as('brand-mod').mutation(api.moderation.close, {
			caseId: (await cases())[0]._id,
			reply: 'Fixed'
		});
		await as('brand-mod').mutation(api.account.deleteMine, {});
		const [closed] = await as('owner').query(api.moderation.cases, { publisherId });
		expect(closed.events.at(-1)).toMatchObject({ by: 'A former member', reply: 'Fixed' });
		expect(await t.run((ctx) => ctx.db.query('reportCases').collect())).toHaveLength(1);
	});

	test('Activity shows it to those who can answer, and not to designers', async () => {
		const { as, report, cases, publisherId } = await seed();
		await report(0);
		await as('brand-mod').mutation(api.moderation.close, {
			caseId: (await cases())[0]._id,
			reply: 'Fixed'
		});
		const actions = async (who: string) =>
			(await as(who).query(api.activity.list, { publisherId, show: 'all', limit: 30 })).lines.map(
				(l) => l.action
			);
		expect(await actions('brand-mod')).toEqual(
			expect.arrayContaining(['case.opened', 'case.closed'])
		);
		expect((await actions('designer')).filter((a) => a.startsWith('case.'))).toEqual([]);
	});
});

describe('the site settling a case', () => {
	test('Keep ends it, Undo puts it back, and a later report opens another', async () => {
		const { as, report, cases, queue, promotionId } = await seed();
		await report(0);
		await as('owner').mutation(api.moderation.escalate, {
			caseId: (await cases())[0]._id,
			message: 'Help'
		});
		await as('site-mod').mutation(api.admin.keep, { promotionId });
		expect(await queue()).toEqual([]);
		expect((await cases())[0]).toMatchObject({ status: 'decided' });
		await as('site-mod').mutation(api.admin.undoKeep, { promotionId });
		expect((await cases())[0].status).toBe('escalated');
		expect(await queue()).toHaveLength(1);

		await as('site-mod').mutation(api.admin.keep, { promotionId });
		vi.advanceTimersByTime(1000);
		await report(1);
		expect((await cases()).map((c) => c.status)).toEqual(['open', 'decided']);
	});

	test('undone after its time ran out, an open case goes to the site', async () => {
		const { as, report, cases, promotionId } = await seed();
		await report(0);
		await report(1, 'Impersonation');
		await as('site-mod').mutation(api.admin.keep, { promotionId });
		vi.setSystemTime(Date.now() + caseLifetimeMs + 1);
		await as('site-mod').mutation(api.admin.undoKeep, { promotionId });
		expect((await cases())[0].status).toBe('escalated');
	});

	test('the Closed list has decisions and what brands closed themselves', async () => {
		const { as, report, cases, promotionId } = await seed();
		await report(0);
		await as('brand-mod').mutation(api.moderation.close, {
			caseId: (await cases())[0]._id,
			reply: 'Fixed'
		});
		vi.advanceTimersByTime(1000);
		await report(1, 'Impersonation');
		const settled = () => as('site-mod').query(api.moderation.settled, {});
		expect(await settled()).toMatchObject([
			{ action: 'case.closed', by: 'Ines Okafor', note: 'Fixed', publisher: 'Alder & Oak' }
		]);
		await as('site-mod').mutation(api.admin.takeDown, { promotionId, reason: 'Impersonation' });
		expect(await settled()).toMatchObject([
			{
				action: 'promotion.removed',
				by: 'Riley Chen',
				reason: 'Impersonation',
				title: 'Oak table',
				canRestore: true
			}
		]);
		const [removed] = await as('other-mod').query(api.moderation.settled, {});
		expect(removed.canRestore).toBe(false);
		// Put back: only the latest decision shows, and an undone Keep isn't one.
		vi.advanceTimersByTime(1000);
		await as('site-mod').mutation(api.admin.restore, { promotionId });
		expect((await settled()).map((s) => s.action)).toContain('promotion.restored');
		expect((await settled()).map((s) => s.action)).not.toContain('promotion.removed');
		vi.advanceTimersByTime(1000);
		await as('site-mod').mutation(api.admin.keep, { promotionId });
		vi.advanceTimersByTime(1000);
		await as('site-mod').mutation(api.admin.undoKeep, { promotionId });
		expect((await settled()).map((s) => s.action)).not.toContain('promotion.kept');
		expect(await errorCode(as('brand-mod').query(api.moderation.settled, {}))).toBe('FORBIDDEN');
	});
});

describe('Site Moderators', () => {
	test('can’t do what is for site admins', async () => {
		const { t, as, publisherId, designer } = await seed();
		const mod = as('site-mod');
		const appealId = await t.run(async (ctx) => {
			const decisionId = await ctx.db.insert('auditEvents', {
				actorId: designer,
				action: 'publisher.suspended',
				publisherId
			});
			return ctx.db.insert('appeals', {
				publisherId,
				decisionId,
				kind: 'suspension',
				message: 'Please',
				appealedBy: designer,
				status: 'waiting'
			});
		});
		const reason = 'Impersonation';
		const refused = [
			mod.mutation(api.admin.approve, { publisherId }),
			mod.mutation(api.admin.decline, { publisherId, reason }),
			mod.mutation(api.admin.suspend, { publisherId, reason }),
			mod.mutation(api.admin.reinstate, { publisherId }),
			mod.mutation(api.admin.verify, { publisherId }),
			mod.mutation(api.admin.unverify, { publisherId }),
			mod.mutation(api.admin.declineVerification, { publisherId, reason }),
			mod.mutation(api.admin.upholdAppeal, { appealId, reply: 'No' }),
			mod.mutation(api.admin.reverseAppeal, { appealId }),
			mod.mutation(api.admin.setSiteModerator, { userId: designer, on: true }),
			mod.query(api.admin.users, {}),
			mod.query(api.admin.user, { userId: designer }),
			mod.query(api.admin.publishers, {}),
			mod.query(api.admin.publisher, { publisherId }),
			mod.query(api.admin.auditLog, { paginationOpts: { numItems: 5, cursor: null } }),
			mod.query(api.admin.auditExport, {}),
			mod.query(api.admin.heldSends, {})
		];
		for (const call of refused) expect(await errorCode(call)).toBe('FORBIDDEN');
		// The appeal waits for a site admin, and isn't shown to a moderator.
		expect(await mod.query(api.admin.queue, {})).toEqual([]);
		expect((await as('admin').query(api.admin.queue, {})).map((i) => i.kind)).toEqual(['appeal']);
	});

	test('brand roles and readers can’t decide for the site', async () => {
		const { as, promotionId, campaignId } = await seed();
		for (const who of ['owner', 'brand-mod', 'reader-0']) {
			const refused = [
				as(who).query(api.admin.queue, {}),
				as(who).mutation(api.admin.keep, { promotionId }),
				as(who).mutation(api.admin.takeDown, { promotionId, reason: 'Impersonation' }),
				as(who).mutation(api.admin.approveSend, { campaignId })
			];
			for (const call of refused) expect(await errorCode(call)).toBe('FORBIDDEN');
		}
	});

	test('never see or decide about a brand whose team they’re on', async () => {
		const { t, as, report, queue, promotionId, revisionId, campaignId, publisherId, siteMod } =
			await seed();
		await report(0, 'Impersonation');
		await as('admin').mutation(api.admin.keep, { promotionId });
		vi.advanceTimersByTime(1000);
		await report(1, 'Impersonation');
		await t.run(async (ctx) => {
			await ctx.db.insert('publisherMemberships', {
				publisherId,
				userId: siteMod,
				role: 'designer'
			});
		});
		const mod = as('site-mod');
		expect(await queue()).toEqual([]);
		expect(await mod.query(api.moderation.settled, {})).toEqual([]);
		expect(await queue('other-mod')).toHaveLength(1);
		const reason = 'Impersonation';
		await t.run((ctx) => ctx.db.patch(campaignId, { status: 'review', held: true }));
		const refused = [
			mod.mutation(api.admin.keep, { promotionId }),
			mod.mutation(api.admin.undoKeep, { promotionId }),
			mod.mutation(api.admin.takeDown, { promotionId, reason }),
			mod.mutation(api.admin.approveSend, { campaignId }),
			mod.mutation(api.admin.rejectSend, { campaignId, reason }),
			mod.mutation(api.admin.reopenSend, { campaignId }),
			mod.query(api.admin.promotion, { promotionId })
		];
		for (const call of refused) expect(await errorCode(call)).toBe('OWN_BRAND');
		await t.run((ctx) =>
			ctx.db.patch(campaignId, {
				status: 'published',
				pendingUpdate: { revisionId, draftVersion: 1, at: 1, warnings: [] }
			})
		);
		for (const call of [
			mod.mutation(api.admin.approveUpdate, { campaignId, revisionId }),
			mod.mutation(api.admin.rejectUpdate, { campaignId, revisionId, reason })
		]) {
			expect(await errorCode(call)).toBe('OWN_BRAND');
		}
		for (const link of [api.admin.contentLink, api.admin.interactiveLink]) {
			expect(await errorCode(mod.query(link, { promotionId, window: linkWindowNow() }))).toBe(
				'OWN_BRAND'
			);
		}
	});

	test('put back only their own takedown, and only before an appeal', async () => {
		const { t, as, promotionId, publisherId, designer } = await seed();
		const takeDown = (who: string) =>
			as(who).mutation(api.admin.takeDown, { promotionId, reason: 'Impersonation' });
		const restore = (who: string) => as(who).mutation(api.admin.restore, { promotionId });
		await takeDown('site-mod');
		expect(await errorCode(restore('other-mod'))).toBe('NOT_YOURS');
		await restore('site-mod');

		vi.advanceTimersByTime(1000);
		await takeDown('admin');
		expect(await errorCode(restore('site-mod'))).toBe('NOT_YOURS');
		await restore('admin');

		vi.advanceTimersByTime(1000);
		await takeDown('site-mod');
		await t.run(async (ctx) => {
			const events = await ctx.db.query('auditEvents').collect();
			await ctx.db.insert('appeals', {
				publisherId,
				decisionId: events.findLast((e) => e.action === 'promotion.removed')!._id,
				kind: 'takedown',
				promotionId,
				message: 'Please',
				appealedBy: designer,
				status: 'waiting'
			});
		});
		expect(await errorCode(restore('site-mod'))).toBe('APPEALED');
		await restore('admin');
	});

	test('taking something down needs a recent confirmation', async () => {
		const { as, promotionId } = await seed();
		vi.setSystemTime(Date.now() + 11 * 60_000);
		expect(
			await errorCode(
				as('site-mod').mutation(api.admin.takeDown, { promotionId, reason: 'Impersonation' })
			)
		).toBe('REVERIFY');
	});

	test('a site admin gives and takes away the role, which is recorded', async () => {
		const { t, as, confirm, designer } = await seed();
		const admin = as('admin');
		const access = () => as('designer').query(api.users.access, {});
		await admin.mutation(api.admin.setSiteModerator, { userId: designer, on: true });
		await admin.mutation(api.admin.setSiteModerator, { userId: designer, on: true });
		expect(await access()).toMatchObject({ siteModerator: true, brandModerator: false });
		expect(await admin.query(api.admin.user, { userId: designer })).toMatchObject({
			siteModerator: true,
			superAdmin: false,
			moderatorSince: { granted: true, by: 'Morgan Reyes' }
		});
		await admin.mutation(api.admin.setSiteModerator, { userId: designer, on: false });
		expect(await access()).toMatchObject({ siteModerator: false });
		const events = await t.run((ctx) => ctx.db.query('platformRoleEvents').collect());
		expect(events.map((e) => e.granted)).toEqual([true, false]);

		// A site admin isn't also made a moderator, and the change needs a recent confirmation.
		const adminId = (await t.run((ctx) => ctx.db.query('users').first()))!._id;
		expect(
			await errorCode(admin.mutation(api.admin.setSiteModerator, { userId: adminId, on: true }))
		).toBe('ALREADY_ADMIN');
		vi.setSystemTime(Date.now() + 11 * 60_000);
		const again = () => admin.mutation(api.admin.setSiteModerator, { userId: designer, on: true });
		expect(await errorCode(again())).toBe('REVERIFY');
		await confirm();
		await again();
	});

	test('having only moderators, a new deployment can still get its first site admin', async () => {
		const { t, as, siteMod } = await seed();
		await t.run(async (ctx) => {
			const row = (await ctx.db.query('platformRoles').collect()).find(
				(r) => r.role === 'superadmin'
			)!;
			await ctx.db.delete(row._id);
		});
		await t.mutation(internal.admin.makeFirstSuperAdmin, { email: 'site-mod@example.com' });
		const rows = await t.run((ctx) =>
			ctx.db
				.query('platformRoles')
				.withIndex('by_user', (q) => q.eq('userId', siteMod))
				.collect()
		);
		expect(rows.map((r) => r.role)).toEqual(['superadmin']);
		expect(await as('site-mod').query(api.users.access, {})).toMatchObject({ superAdmin: true });
	});
});
