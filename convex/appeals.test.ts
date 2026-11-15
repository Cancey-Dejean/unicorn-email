import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import { publishRevision, storeArtifact } from './promotions';
import schema from './schema';
import { modules } from './test.setup';

/**
 * Two SuperAdmins (Morgan and Priya), Alder & Oak with an owner and a designer, and one live
 * promotion. Everyone confirmed it's them just now, so privileged actions go through.
 */
async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string, name: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId, name });
		const morgan = await user('morgan', 'Morgan Reyes');
		const priya = await user('priya', 'Priya Nair');
		const owner = await user('owner', 'Hannah Okafor');
		const designer = await user('designer', 'Sam Okafor');
		for (const userId of [morgan, priya]) {
			await ctx.db.insert('platformRoles', { userId, role: 'superadmin' });
		}
		const publisherId = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Furniture.',
			createdBy: owner
		});
		await ctx.db.insert('publisherMemberships', { publisherId, userId: owner, role: 'owner' });
		await ctx.db.insert('publisherMemberships', {
			publisherId,
			userId: designer,
			role: 'designer'
		});
		const promotionId = await ctx.db.insert('promotions', {
			publisherId,
			title: 'Working title',
			createdBy: owner,
			status: 'active'
		});
		const artifactId = await storeArtifact(ctx, { publisherId, html: '<p>Oak</p>', css: '' });
		await publishRevision(ctx, {
			promotionId,
			artifactId,
			title: 'The Autumn Table',
			preheader: '',
			publishedBy: owner
		});
		for (const u of await ctx.db.query('users').collect()) {
			await ctx.db.insert('adminReverifications', {
				userId: u._id,
				sid: `sess_${u.clerkId}`,
				verifiedAt: Date.now()
			});
		}
		return { publisherId, promotionId };
	});
	const as = (clerkId: string) =>
		t.withIdentity({
			issuer: 'clerk',
			subject: clerkId,
			tokenIdentifier: `clerk|${clerkId}`,
			sid: `sess_${clerkId}`
		});
	return {
		t,
		...ids,
		as,
		morgan: as('morgan'),
		priya: as('priya'),
		owner: as('owner'),
		designer: as('designer')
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

/** Morgan takes the promotion down; returns the decision. */
async function takenDown(seeded: Awaited<ReturnType<typeof seed>>) {
	await seeded.morgan.mutation(api.admin.takeDown, {
		promotionId: seeded.promotionId,
		reason: 'Spam or misleading',
		note: 'Checked the site, write to someone@example.com'
	});
	const { actions } = await seeded.owner.query(api.appeals.standing, {
		publisherId: seeded.publisherId
	});
	return actions[0];
}

describe('standing', () => {
	test('members see each decision with its reason, never the note', async () => {
		const seeded = await seed();
		const { designer, owner, as, publisherId } = seeded;
		expect(await errorCode(as('morgan').query(api.appeals.standing, { publisherId }))).toBe(
			'FORBIDDEN'
		);
		const decision = await takenDown(seeded);
		expect(decision).toMatchObject({
			kind: 'takedown',
			subject: 'The Autumn Table',
			reason: 'Spam or misleading',
			inForce: true,
			appeal: null
		});
		const standing = await designer.query(api.appeals.standing, { publisherId });
		expect(standing).toMatchObject({ status: 'approved', canAppeal: false });
		expect((await owner.query(api.appeals.standing, { publisherId })).canAppeal).toBe(true);
		expect(JSON.stringify(standing)).not.toContain('Checked the site');
	});

	test('a suspension shows with its reason while it lasts', async () => {
		const { morgan, owner, publisherId } = await seed();
		await morgan.mutation(api.admin.suspend, { publisherId, reason: 'Impersonation' });
		const standing = await owner.query(api.appeals.standing, { publisherId });
		expect(standing).toMatchObject({ status: 'suspended', statusReason: 'Impersonation' });
		expect(standing.actions[0]).toMatchObject({
			kind: 'suspension',
			subject: 'Alder & Oak',
			inForce: true
		});
		await morgan.mutation(api.admin.reinstate, { publisherId });
		const after = await owner.query(api.appeals.standing, { publisherId });
		expect(after.statusReason).toBeUndefined();
		expect(after.actions[0].inForce).toBe(false);
	});
});

describe('a long history', () => {
	test('the 50 most recent show, and an older one still in force stays appealable', async () => {
		const seeded = await seed();
		const { t, morgan, owner, publisherId } = seeded;
		// The promotion goes down first, then the publisher is suspended and reinstated 55 times.
		await takenDown(seeded);
		for (let i = 0; i < 55; i++) {
			await morgan.mutation(api.admin.suspend, {
				publisherId,
				reason: 'Other',
				note: `Round ${i}`
			});
			await morgan.mutation(api.admin.reinstate, { publisherId });
		}
		const standing = await owner.query(api.appeals.standing, { publisherId });
		expect(standing.more).toBe(true);
		expect(standing.actions).toHaveLength(51);
		const oldest = standing.actions.at(-1)!;
		expect(oldest).toMatchObject({ kind: 'takedown', inForce: true });
		expect(standing.actions.slice(0, 50).every((a) => a.kind === 'suspension' && !a.inForce)).toBe(
			true
		);
		await owner.mutation(api.appeals.appeal, {
			publisherId,
			decisionId: oldest.decisionId,
			message: 'Still down, please look.'
		});
		const events = await t.run((ctx) => ctx.db.query('auditEvents').collect());
		expect(events).toHaveLength(111);
	});
});

describe('appealing', () => {
	test('an owner appeals once, with a message, while the decision holds', async () => {
		const seeded = await seed();
		const { owner, designer, publisherId } = seeded;
		const { decisionId } = await takenDown(seeded);
		const send = (who: typeof owner, message: string) =>
			who.mutation(api.appeals.appeal, { publisherId, decisionId, message });

		expect(await errorCode(send(designer, 'Please look again.'))).toBe('FORBIDDEN');
		expect(await errorCode(send(owner, '   '))).toBe('INVALID');
		expect(await errorCode(send(owner, 'x'.repeat(1001)))).toBe('INVALID');
		await send(owner, '  The code applied at checkout all week.  ');
		expect(await errorCode(send(owner, 'And again.'))).toBe('ALREADY_APPEALED');

		const [action] = (await owner.query(api.appeals.standing, { publisherId })).actions;
		expect(action.appeal).toMatchObject({
			status: 'waiting',
			message: 'The code applied at checkout all week.'
		});
	});

	test('a decision no longer in force, or another publisher’s, can’t be appealed', async () => {
		const seeded = await seed();
		const { owner, morgan, publisherId, promotionId, t } = seeded;
		const { decisionId } = await takenDown(seeded);
		await morgan.mutation(api.admin.restore, { promotionId });
		expect(
			await errorCode(
				owner.mutation(api.appeals.appeal, { publisherId, decisionId, message: 'Hi' })
			)
		).toBe('WRONG_STATUS');

		const other = await t.run(async (ctx) => {
			const owner2 = await ctx.db.insert('users', { tokenIdentifier: 'clerk|o2', clerkId: 'o2' });
			const id = await ctx.db.insert('publishers', {
				name: 'Birch Lane',
				slug: 'birch-lane',
				status: 'approved',
				category: 'Home',
				description: 'Things.',
				createdBy: owner2
			});
			await ctx.db.insert('publisherMemberships', {
				publisherId: id,
				userId: owner2,
				role: 'owner'
			});
			return id;
		});
		expect(
			await errorCode(
				seeded
					.as('o2')
					.mutation(api.appeals.appeal, { publisherId: other, decisionId, message: 'Mine?' })
			)
		).toBe('NOT_FOUND');
	});
});

describe('deciding', () => {
	async function appealed() {
		const seeded = await seed();
		const { decisionId } = await takenDown(seeded);
		await seeded.owner.mutation(api.appeals.appeal, {
			publisherId: seeded.publisherId,
			decisionId,
			message: 'The code applied at checkout all week.'
		});
		const [item] = await seeded.priya.query(api.admin.queue, {});
		return { ...seeded, item, appealId: item.appeal!.appealId };
	}

	test('the appeal is in the queue with the decision, its note and the promotion', async () => {
		const { item, morgan } = await appealed();
		expect(item).toMatchObject({
			kind: 'appeal',
			title: 'The Autumn Table',
			html: '<p>Oak</p>',
			appeal: {
				kind: 'takedown',
				reason: 'Spam or misleading',
				note: 'Checked the site, write to [redacted]',
				decidedBy: 'Morgan Reyes',
				message: 'The code applied at checkout all week.',
				ownDecision: false
			}
		});
		const [own] = await morgan.query(api.admin.queue, {});
		expect(own.appeal?.ownDecision).toBe(true);
	});

	test('the admin who decided can’t decide its appeal while another admin exists', async () => {
		const { morgan, appealId } = await appealed();
		expect(
			await errorCode(morgan.mutation(api.admin.upholdAppeal, { appealId, reply: 'It stands.' }))
		).toBe('SAME_ADMIN');
		expect(await errorCode(morgan.mutation(api.admin.reverseAppeal, { appealId }))).toBe(
			'SAME_ADMIN'
		);
	});

	test('upholding keeps it down, and the publisher sees the reply', async () => {
		const { priya, owner, publisherId, appealId, t } = await appealed();
		expect(await errorCode(priya.mutation(api.admin.upholdAppeal, { appealId, reply: ' ' }))).toBe(
			'INVALID'
		);
		await priya.mutation(api.admin.upholdAppeal, {
			appealId,
			reply: 'The code covered two of the six pieces.'
		});
		const [action] = (await owner.query(api.appeals.standing, { publisherId })).actions;
		expect(action).toMatchObject({
			inForce: true,
			appeal: { status: 'upheld', reply: 'The code covered two of the six pieces.' }
		});
		expect(await priya.query(api.admin.queue, {})).toEqual([]);
		expect(await errorCode(priya.mutation(api.admin.reverseAppeal, { appealId }))).toBe(
			'WRONG_STATUS'
		);
		const actions = await t.run(async (ctx) =>
			(await ctx.db.query('auditEvents').collect()).map((e) => e.action)
		);
		expect(actions).toEqual(['promotion.removed', 'appeal.upheld']);
	});

	test('reversing restores the promotion and records both', async () => {
		const { priya, owner, publisherId, promotionId, appealId, t } = await appealed();
		await priya.mutation(api.admin.reverseAppeal, { appealId });
		const promotion = await t.run((ctx) => ctx.db.get(promotionId));
		expect(promotion?.status).toBe('active');
		const [action] = (await owner.query(api.appeals.standing, { publisherId })).actions;
		expect(action).toMatchObject({ inForce: false, appeal: { status: 'reversed' } });
		const actions = await t.run(async (ctx) =>
			(await ctx.db.query('auditEvents').collect()).map((e) => e.action)
		);
		expect(actions).toEqual(['promotion.removed', 'promotion.restored', 'appeal.reversed']);
	});

	test('a suspension appeal reversed reinstates the publisher', async () => {
		const { morgan, priya, owner, publisherId } = await seed();
		await morgan.mutation(api.admin.suspend, { publisherId, reason: 'Impersonation' });
		const [decision] = (await owner.query(api.appeals.standing, { publisherId })).actions;
		await owner.mutation(api.appeals.appeal, {
			publisherId,
			decisionId: decision.decisionId,
			message: 'We are the real Alder & Oak.'
		});
		const [item] = await priya.query(api.admin.queue, {});
		expect(item).toMatchObject({ kind: 'appeal', appeal: { kind: 'suspension' } });
		expect(item.html).toBeUndefined();
		await priya.mutation(api.admin.reverseAppeal, { appealId: item.appeal!.appealId });
		expect((await owner.query(api.appeals.standing, { publisherId })).status).toBe('approved');
	});

	test('restoring from elsewhere answers a waiting appeal too', async () => {
		const { priya, owner, publisherId, promotionId } = await appealed();
		await priya.mutation(api.admin.restore, { promotionId });
		const [action] = (await owner.query(api.appeals.standing, { publisherId })).actions;
		expect(action.appeal?.status).toBe('reversed');
		expect(await priya.query(api.admin.queue, {})).toEqual([]);
	});

	test('a lone admin can decide an appeal of their own decision', async () => {
		const { t, morgan, appealId } = await appealed();
		await t.run(async (ctx) => {
			const priya = (await ctx.db.query('users').collect()).find((u) => u.clerkId === 'priya')!;
			const role = (await ctx.db.query('platformRoles').collect()).find(
				(r) => r.userId === priya._id
			)!;
			await ctx.db.delete(role._id);
		});
		await morgan.mutation(api.admin.upholdAppeal, { appealId, reply: 'It stands.' });
	});
});
