import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, expect, test, vi } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import schema from './schema';
import { modules } from './test.setup';

// Updating a sent promotion without sending it again (design 37).

beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});

/** A promotion sent to two followers, one of whom has read it. */
async function sent({ verified = true } = {}) {
	const t = convexTest(schema, modules);
	const publisherId = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const designer = await user('designer');
		const publisherId = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Test publisher.',
			createdBy: designer,
			verifiedAt: 0
		});
		await ctx.db.insert('publisherMemberships', { publisherId, userId: designer, role: 'owner' });
		for (const name of ['reader', 'other-reader']) {
			await ctx.db.insert('subscriptions', {
				subscriberId: await user(name),
				publisherId,
				consentedAt: 0,
				source: 'seed'
			});
		}
		await user('outsider');
		const admin = await user('admin');
		await ctx.db.insert('platformRoles', { userId: admin, role: 'superadmin' });
		await ctx.db.insert('adminReverifications', {
			userId: admin,
			sid: 'sess_admin',
			verifiedAt: Date.now()
		});
		return publisherId;
	});
	const as = (clerkId: string) =>
		t.withIdentity({
			issuer: 'clerk',
			subject: clerkId,
			tokenIdentifier: `clerk|${clerkId}`,
			sid: `sess_${clerkId}`
		});
	const designer = as('designer');
	const { promotionId, templateId } = await designer.mutation(api.templates.startPromotion, {
		templateId: await designer.mutation(api.templates.create, { publisherId, name: 'Blank' }),
		title: 'Autumn table'
	});
	let version = 1;
	const write = async (html: string) => {
		await designer.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: version++,
			html,
			css: ''
		});
	};
	const publish = async (subject: string) => {
		const campaignId = await designer.action(api.campaigns.publish, {
			templateId,
			version,
			subject,
			preheader: 'Made to order',
			idempotencyKey: crypto.randomUUID()
		});
		await t.finishAllScheduledFunctions(vi.runAllTimers);
		return campaignId;
	};
	await write('<h1>Six new peices</h1>');
	const campaignId = await publish('The autumn table');
	if (!verified) {
		await t.run((ctx) => ctx.db.patch(publisherId, { verifiedAt: undefined }));
	}
	const deliveryOf = async (who: string, campaign: Id<'campaigns'> = campaignId) =>
		await t.run(async (ctx) => {
			const user = (await ctx.db.query('users').collect()).find((u) => u.clerkId === who)!;
			return (await ctx.db.query('inboxDeliveries').collect()).find(
				(d) => d.subscriberId === user._id && d.campaignId === campaign
			)!;
		});
	const reads = async (who: string, campaign?: Id<'campaigns'>) => {
		const shown = await as(who).query(api.inbox.get, {
			deliveryId: (await deliveryOf(who, campaign))._id
		});
		if (shown === null || 'removed' in shown) throw new Error('Not readable');
		return shown;
	};
	return {
		t,
		as,
		designer,
		admin: as('admin'),
		publisherId,
		promotionId,
		templateId,
		campaignId,
		write,
		publish,
		reads,
		deliveryOf,
		update: () => designer.action(api.campaigns.update, { templateId, version }),
		panel: async () => (await designer.query(api.campaigns.forDraft, { templateId }))!,
		listed: async () =>
			(await designer.query(api.studio.promotions, { publisherId })).find(
				(p) => p._id === promotionId
			)!,
		waiting: async () =>
			(await as('admin').query(api.admin.queue, {})).filter((i) => i.kind === 'update')
	};
}

async function errorCode(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string }>).data.code;
}

test('changes what followers have, and nothing else about their copy', async () => {
	const s = await sent();
	const before = await s.deliveryOf('reader');
	await s
		.as('reader')
		.mutation(api.inbox.update, { deliveryIds: [before._id], read: true, favorite: true });
	const kept = await s.deliveryOf('reader');
	expect((await s.reads('reader')).updatedAt).toBeUndefined();

	await s.write('<h1>Six new pieces</h1>');
	expect(await s.listed()).toMatchObject({
		status: 'published',
		changes: 'unsent',
		updated: false
	});
	vi.setSystemTime(Date.now() + 1000);
	expect(await s.update()).toBe('updated');

	for (const who of ['reader', 'other-reader']) {
		const shown = await s.reads(who);
		expect(shown.html).toContain('pieces');
		expect(shown).toMatchObject({
			updatedAt: Date.now(),
			revisionNumber: 2,
			delivery: { title: 'The autumn table', preheader: 'Made to order' }
		});
	}
	// Not one delivery was written, so read, favorite and when it arrived are as they were.
	expect(await s.deliveryOf('reader')).toEqual(kept);
	expect(await s.as('reader').query(api.inbox.counts, {})).toMatchObject({ unread: 0, inbox: 1 });
	expect(await s.as('other-reader').query(api.inbox.counts, {})).toMatchObject({ unread: 1 });
	expect(await s.listed()).toMatchObject({ updated: true, delivered: 2 });
	expect((await s.listed()).changes).toBeUndefined();
	expect((await s.panel()).sent).toMatchObject({ draftChanged: false, updatedAt: Date.now() });
	expect(
		await s.designer.query(api.studio.published, { promotionId: s.promotionId })
	).toMatchObject({ html: expect.stringContaining('pieces') });
});

test('isn’t a send, keeps every version, and does nothing twice', async () => {
	const s = await sent();
	await s.write('<h1>Six new pieces</h1>');
	await s.update();
	expect(await s.update()).toBe('updated');
	const rows = await s.t.run(async (ctx) => ({
		campaigns: await ctx.db.query('campaigns').collect(),
		revisions: await ctx.db.query('publicationRevisions').collect(),
		deliveries: await ctx.db.query('inboxDeliveries').collect()
	}));
	expect(rows.campaigns).toHaveLength(1);
	expect(rows.deliveries).toHaveLength(2);
	expect(rows.revisions.map((r) => r.number)).toEqual([1, 2]);
	// What went out stays on record, for the report and for a subject test.
	expect(rows.campaigns[0].revisionId).toBe(rows.revisions[0]._id);
});

test('only the latest send changes; the public page keeps the date it went out', async () => {
	const s = await sent();
	await s.designer.mutation(api.promotions.setVisibility, {
		promotionId: s.promotionId,
		visibility: 'public'
	});
	await s.write('<h1>Second</h1>');
	const second = await s.publish('Again');
	const startedAt = await s.t.run(async (ctx) => (await ctx.db.get(second))!.startedAt);
	vi.setSystemTime(Date.now() + 40 * 24 * 60 * 60 * 1000);
	await s.write('<h1>Third</h1>');
	await s.update();
	expect((await s.reads('reader')).html).toContain('peices');
	expect((await s.reads('reader', second)).html).toContain('Third');
	const page = await s.t.query(api.brands.brand, { slug: 'alder-oak' });
	expect(JSON.stringify(page)).toContain(`"publishedAt":${startedAt}`);
	// An update to an older one isn't one published this month.
	expect(await s.designer.query(api.studio.summary, { publisherId: s.publisherId })).toMatchObject({
		publishedThisMonth: 0,
		publishedByMonth: expect.arrayContaining([
			{ month: new Date(startedAt).toISOString().slice(0, 7), count: 1 }
		])
	});
});

test('refuses a draft that fails the checks, has moved on, or was never sent', async () => {
	const s = await sent();
	await s.write('<h1>Hi</h1><script>a()</script>');
	expect(await errorCode(s.update())).toBe('CHECKS_FAILED');
	expect(
		await errorCode(
			s.designer.action(api.campaigns.update, { templateId: s.templateId, version: 1 })
		)
	).toBe('CHANGED');
	expect(
		await errorCode(
			s.as('outsider').action(api.campaigns.update, { templateId: s.templateId, version: 3 })
		)
	).toBe('FORBIDDEN');
	expect((await s.reads('reader')).html).toContain('peices');

	const { templateId } = await s.designer.mutation(api.templates.startPromotion, {
		templateId: await s.designer.mutation(api.templates.create, {
			publisherId: s.publisherId,
			name: 'New'
		}),
		title: 'Unsent'
	});
	await s.designer.mutation(api.templates.autosave, {
		templateId,
		expectedVersion: 1,
		html: '<h1>Unsent</h1>',
		css: ''
	});
	expect(await errorCode(s.designer.action(api.campaigns.update, { templateId, version: 2 }))).toBe(
		'NOT_PUBLISHED'
	);
});

test('an update from a brand that isn’t verified waits for an admin', async () => {
	const s = await sent({ verified: false });
	await s.write('<h1>Six new pieces</h1>');
	expect(await s.update()).toBe('review');
	expect(await s.update()).toBe('review');
	expect((await s.reads('reader')).html).toContain('peices');
	expect((await s.panel()).sent).toMatchObject({ updateHeld: true, status: 'published' });
	expect(await s.listed()).toMatchObject({ changes: 'review', updated: false });
	// Nothing else can go out while it waits.
	expect(await errorCode(s.publish('Again'))).toBe('ALREADY_PUBLISHING');

	const [item] = await s.waiting();
	expect(item).toMatchObject({ title: 'The autumn table', campaignId: s.campaignId });
	expect(item.html).toContain('pieces');
	const decision = { campaignId: s.campaignId, revisionId: item.revisionId! };
	await expect(s.designer.mutation(api.admin.approveUpdate, decision)).rejects.toThrow();
	await s.admin.mutation(api.admin.approveUpdate, decision);
	expect((await s.reads('reader')).html).toContain('pieces');
	expect(await s.waiting()).toEqual([]);
	expect((await s.panel()).sent).toMatchObject({ updateHeld: false, draftChanged: false });
});

test('a waiting update can be taken back, and the one approved is the one looked at', async () => {
	const s = await sent({ verified: false });
	await s.write('<h1>Harmless</h1>');
	await s.update();
	const [seen] = await s.waiting();
	expect(
		await errorCode(
			s.as('outsider').mutation(api.campaigns.withdrawUpdate, { campaignId: s.campaignId })
		)
	).toBe('FORBIDDEN');
	await s.designer.mutation(api.campaigns.withdrawUpdate, { campaignId: s.campaignId });
	expect(await s.waiting()).toEqual([]);

	await s.write('<h1>Swapped</h1>');
	await s.update();
	expect(
		await errorCode(
			s.admin.mutation(api.admin.approveUpdate, {
				campaignId: s.campaignId,
				revisionId: seen.revisionId!
			})
		)
	).toBe('WRONG_STATUS');
	expect((await s.reads('reader')).html).toContain('peices');
});

test('a rejected update leaves followers as they were, and says why without the note', async () => {
	const s = await sent({ verified: false });
	await s.write('<h1>Six new pieces</h1>');
	await s.update();
	const [item] = await s.waiting();
	await s.admin.mutation(api.admin.rejectUpdate, {
		campaignId: s.campaignId,
		revisionId: item.revisionId!,
		reason: 'Spam or misleading',
		note: 'Same as before.'
	});
	expect((await s.reads('reader')).html).toContain('peices');
	const panel = await s.panel();
	expect(panel.sent).toMatchObject({
		updateRejected: 'Spam or misleading',
		draftChanged: true,
		updateHeld: false
	});
	expect(JSON.stringify(panel)).not.toContain('Same as before');
	expect(await s.listed()).toMatchObject({ changes: 'rejected' });
	// It can be tried again.
	expect(await s.update()).toBe('review');
});

test('taking the promotion down or suspending the brand drops a waiting update', async () => {
	for (const how of ['takeDown', 'suspend'] as const) {
		const s = await sent({ verified: false });
		await s.write('<h1>Six new pieces</h1>');
		await s.update();
		const reason = 'Spam or misleading';
		if (how === 'takeDown') {
			await s.admin.mutation(api.admin.takeDown, { promotionId: s.promotionId, reason });
			expect(await errorCode(s.update())).toBe('NOT_FOUND');
		} else {
			await s.admin.mutation(api.admin.suspend, { publisherId: s.publisherId, reason });
			expect(await errorCode(s.update())).toBe('PUBLISHER_INACTIVE');
		}
		expect(await s.waiting()).toEqual([]);
	}
});

test('a report made after an update is about the version it shows', async () => {
	const s = await sent();
	await s.write('<h1>Six new pieces</h1>');
	await s.update();
	const { _id } = await s.deliveryOf('reader');
	await s.as('reader').mutation(api.inbox.report, {
		deliveryId: _id,
		reason: 'Scam or misleading'
	});
	const { report, campaign } = await s.t.run(async (ctx) => ({
		report: (await ctx.db.query('promotionReports').collect())[0],
		campaign: (await ctx.db.get(s.campaignId))!
	}));
	expect(report.revisionId).toBe(campaign.update!.revisionId);
});
