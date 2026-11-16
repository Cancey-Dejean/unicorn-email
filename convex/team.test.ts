import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import { rateLimits } from './lib/rateLimits';
import { inviteLifetimeMs } from './lib/team';
import schema from './schema';
import { modules } from './test.setup';

// Fake timers, so the scheduled invite emails wait instead of running.
beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});

/** Alder & Oak with an owner, an admin and a designer; a stranger; someone to invite. */
async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string, email: string, name?: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId, email, name });
		const owner = await user('owner', 'maya@alderandoak.com', 'Maya Lindqvist');
		const admin = await user('admin', 'theo@alderandoak.com', 'Theo Barros');
		const designer = await user('designer', 'ines@studio-okafor.com', 'Ines Okafor');
		await user('stranger', 'someone@example.com');
		const june = await user('june', 'June@Lowlight.Studio', 'June Park');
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
			userId: admin,
			role: 'publisher_admin'
		});
		await ctx.db.insert('publisherMemberships', {
			publisherId,
			userId: designer,
			role: 'designer'
		});
		return { owner, admin, designer, june, publisherId };
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	const events = () => t.run((ctx) => ctx.db.query('teamEvents').collect());
	const invites = () => t.run((ctx) => ctx.db.query('publisherInvites').collect());
	const scheduled = () => t.run((ctx) => ctx.db.system.query('_scheduled_functions').collect());
	return { t, as, events, invites, scheduled, ...ids };
}

async function errorCode(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string }>).data.code;
}

describe('inviting', () => {
	test('the owner or an admin invites by email, which is queued and logged', async () => {
		const { as, publisherId, invites, events, scheduled } = await seed();
		await as('owner').mutation(api.team.invite, {
			publisherId,
			email: '  Sol@Fieldwork.Design ',
			role: 'designer'
		});
		await as('admin').mutation(api.team.invite, {
			publisherId,
			email: 'kai@example.com',
			role: 'publisher_admin'
		});
		const [first, second] = await invites();
		expect(first).toMatchObject({
			email: 'sol@fieldwork.design',
			role: 'designer',
			status: 'waiting'
		});
		expect(first!.token).toMatch(/^[0-9a-f]{64}$/);
		expect(first!.expiresAt - first!.emailedAt).toBe(inviteLifetimeMs);
		expect(second).toMatchObject({ email: 'kai@example.com', role: 'publisher_admin' });
		expect((await scheduled()).map((s) => s.name)).toEqual([
			'teamEmails:sendInvite',
			'teamEmails:sendInvite'
		]);
		expect((await events()).map((e) => [e.action, e.email, e.role])).toEqual([
			['invited', 'sol@fieldwork.design', 'designer'],
			['invited', 'kai@example.com', 'publisher_admin']
		]);
	});

	test('designers and strangers can’t invite', async () => {
		const { as, publisherId } = await seed();
		const args = { publisherId, email: 'sol@fieldwork.design', role: 'designer' as const };
		expect(await errorCode(as('designer').mutation(api.team.invite, args))).toBe('FORBIDDEN');
		expect(await errorCode(as('stranger').mutation(api.team.invite, args))).toBe('FORBIDDEN');
	});

	test('a bad address, or someone already on the team, is refused', async () => {
		const { as, publisherId } = await seed();
		const owner = as('owner');
		const invite = (email: string) =>
			owner.mutation(api.team.invite, { publisherId, email, role: 'designer' });
		expect(await errorCode(invite('not an address'))).toBe('INVALID_EMAIL');
		expect(await errorCode(invite('INES@studio-okafor.com'))).toBe('ALREADY_MEMBER');
	});

	test('inviting an address already waiting changes its role and emails it again', async () => {
		const { as, publisherId, invites, scheduled } = await seed();
		const owner = as('owner');
		const first = await owner.mutation(api.team.invite, {
			publisherId,
			email: 'sol@fieldwork.design',
			role: 'designer'
		});
		vi.advanceTimersByTime(1000);
		const again = await owner.mutation(api.team.invite, {
			publisherId,
			email: 'SOL@fieldwork.design',
			role: 'publisher_admin'
		});
		expect(again).toBe(first);
		expect(await invites()).toMatchObject([{ role: 'publisher_admin' }]);
		expect(await scheduled()).toHaveLength(2);
	});

	test('emailing invites is limited per publisher', async () => {
		const { as, publisherId } = await seed();
		const owner = as('owner');
		const invite = (i: number) =>
			owner.mutation(api.team.invite, {
				publisherId,
				email: `p${i}@example.com`,
				role: 'designer'
			});
		for (let i = 0; i < rateLimits.teamInvite.limit; i++) await invite(i);
		expect(await errorCode(invite(999))).toBe('RATE_LIMITED');
	});

	test('the email goes only while the invite waits as it was when queued', async () => {
		const { t, as, publisherId } = await seed();
		const inviteId = await as('owner').mutation(api.team.invite, {
			publisherId,
			email: 'sol@fieldwork.design',
			role: 'designer'
		});
		const { emailedAt } = (await t.run((ctx) => ctx.db.get(inviteId)))!;
		expect(await t.query(internal.team.forEmail, { inviteId, emailedAt })).toMatchObject({
			to: 'sol@fieldwork.design',
			publisherName: 'Alder & Oak',
			inviterName: 'Maya Lindqvist',
			roleSentence:
				'As a designer you can make, edit and publish promotions, and see their reports.'
		});
		// Emailed again since: the older queued email has nothing to send.
		vi.advanceTimersByTime(1000);
		await as('owner').mutation(api.team.resend, { inviteId });
		expect(await t.query(internal.team.forEmail, { inviteId, emailedAt })).toBeNull();
		await as('owner').mutation(api.team.withdraw, { inviteId });
		const latest = (await t.run((ctx) => ctx.db.get(inviteId)))!.emailedAt;
		expect(await t.query(internal.team.forEmail, { inviteId, emailedAt: latest })).toBeNull();
	});
});

describe('the team', () => {
	test('everyone on it sees it; only the owner and admins see invites', async () => {
		const { as, publisherId } = await seed();
		await as('owner').mutation(api.team.invite, {
			publisherId,
			email: 'sol@fieldwork.design',
			role: 'designer'
		});
		const asOwner = await as('owner').query(api.team.team, { publisherId });
		expect(asOwner.canManage).toBe(true);
		expect(asOwner.members.map((m) => [m.name, m.role, m.you])).toEqual([
			['Maya Lindqvist', 'owner', true],
			['Theo Barros', 'publisher_admin', false],
			['Ines Okafor', 'designer', false]
		]);
		expect(asOwner.invites).toHaveLength(1);

		const asDesigner = await as('designer').query(api.team.team, { publisherId });
		expect(asDesigner).toMatchObject({ canManage: false, yourRole: 'designer', invites: [] });
		expect(await errorCode(as('stranger').query(api.team.team, { publisherId }))).toBe('FORBIDDEN');
	});

	test('roles change, and people are removed, with each change logged', async () => {
		const { as, publisherId, designer, admin, events } = await seed();
		await as('admin').mutation(api.team.setRole, {
			publisherId,
			userId: designer,
			role: 'publisher_admin'
		});
		await as('owner').mutation(api.team.remove, { publisherId, userId: admin });
		const team = await as('owner').query(api.team.team, { publisherId });
		expect(team.members.map((m) => m.role)).toEqual(['owner', 'publisher_admin']);
		expect((await events()).map((e) => [e.action, e.role, e.previousRole])).toEqual([
			['role.changed', 'publisher_admin', 'designer'],
			['removed', undefined, 'publisher_admin']
		]);
		// The removed admin can no longer act for the publisher.
		expect(await errorCode(as('admin').query(api.team.team, { publisherId }))).toBe('FORBIDDEN');
	});

	test('nobody changes the owner, or themselves, and designers change nobody', async () => {
		const { as, publisherId, owner, admin } = await seed();
		expect(
			await errorCode(
				as('admin').mutation(api.team.setRole, { publisherId, userId: owner, role: 'designer' })
			)
		).toBe('OWNER');
		expect(
			await errorCode(as('admin').mutation(api.team.remove, { publisherId, userId: owner }))
		).toBe('OWNER');
		expect(
			await errorCode(
				as('admin').mutation(api.team.setRole, { publisherId, userId: admin, role: 'designer' })
			)
		).toBe('NOT_YOURSELF');
		expect(
			await errorCode(as('designer').mutation(api.team.remove, { publisherId, userId: admin }))
		).toBe('FORBIDDEN');
	});
});

describe('joining', () => {
	async function invited() {
		const fixture = await seed();
		const inviteId = await fixture.as('owner').mutation(api.team.invite, {
			publisherId: fixture.publisherId,
			email: 'june@lowlight.studio',
			role: 'designer'
		});
		const { token } = (await fixture.t.run((ctx) => ctx.db.get(inviteId)))!;
		return { ...fixture, inviteId, token };
	}

	test('the invited address joins with the invite’s role', async () => {
		const { t, as, publisherId, june, token, inviteId, events } = await invited();
		expect(await t.query(api.team.invitation, { token })).toMatchObject({
			publisherName: 'Alder & Oak',
			inviterName: 'Maya Lindqvist',
			email: 'june@lowlight.studio',
			role: 'designer',
			state: 'waiting',
			yourEmail: null,
			member: false
		});
		expect(await as('june').mutation(api.team.accept, { token })).toBe(publisherId);
		const membership = await t.run((ctx) =>
			ctx.db
				.query('publisherMemberships')
				.withIndex('by_publisher_user', (q) => q.eq('publisherId', publisherId).eq('userId', june))
				.unique()
		);
		expect(membership?.role).toBe('designer');
		expect((await t.run((ctx) => ctx.db.get(inviteId)))?.status).toBe('accepted');
		expect((await events()).at(-1)).toMatchObject({ action: 'joined', userId: june });
		expect(await as('june').query(api.team.invitation, { token })).toMatchObject({
			state: 'accepted',
			member: true
		});
		expect(await errorCode(as('june').mutation(api.team.accept, { token }))).toBe('NOT_WAITING');
	});

	test('someone signed in with another address can’t use the link', async () => {
		const { as, token } = await invited();
		expect(await errorCode(as('stranger').mutation(api.team.accept, { token }))).toBe(
			'WRONG_ACCOUNT'
		);
		expect(await errorCode(as('stranger').mutation(api.team.decline, { token }))).toBe(
			'WRONG_ACCOUNT'
		);
	});

	test('declining, withdrawing and expiry each end the invite', async () => {
		const declined = await invited();
		await declined.as('june').mutation(api.team.decline, { token: declined.token });
		expect((await declined.events()).at(-1)?.action).toBe('declined');

		const withdrawn = await invited();
		await withdrawn.as('admin').mutation(api.team.withdraw, { inviteId: withdrawn.inviteId });
		expect(
			await errorCode(withdrawn.as('june').mutation(api.team.accept, { token: withdrawn.token }))
		).toBe('NOT_WAITING');

		const expired = await invited();
		vi.setSystemTime(Date.now() + inviteLifetimeMs + 1);
		expect(await expired.t.query(api.team.invitation, { token: expired.token })).toMatchObject({
			state: 'expired'
		});
		expect(
			await errorCode(expired.as('june').mutation(api.team.accept, { token: expired.token }))
		).toBe('EXPIRED');
		// Emailing it again gives it another 14 days.
		await expired.as('owner').mutation(api.team.resend, { inviteId: expired.inviteId });
		await expired.as('june').mutation(api.team.accept, { token: expired.token });
	});

	test('a link that isn’t an invite’s shows nothing', async () => {
		const { t } = await seed();
		expect(await t.query(api.team.invitation, { token: 'nope' })).toBeNull();
	});
});
