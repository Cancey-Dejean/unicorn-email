import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { slugFor } from './lib/publisherApplication';
import { rateLimits } from './lib/rateLimits';
import schema from './schema';
import { modules } from './test.setup';

/** An applicant, a member of an existing publisher, and an admin. */
async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', {
				tokenIdentifier: `clerk|${clerkId}`,
				clerkId,
				email: `${clerkId}@example.com`
			});
		const applicant = await user('applicant');
		const designer = await user('designer');
		const admin = await user('admin');
		await ctx.db.insert('platformRoles', { userId: admin, role: 'superadmin' });
		const alderOak = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-and-oak',
			status: 'approved',
			category: 'Home',
			description: 'Furniture.',
			createdBy: designer
		});
		await ctx.db.insert('publisherMemberships', {
			publisherId: alderOak,
			userId: designer,
			role: 'owner'
		});
		return { applicant, designer, admin, alderOak };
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
	return { t, as, ...ids };
}

const form = { name: 'Copper Pot', category: 'Home', description: 'Cookware that lasts.' };

const refusal = (promise: Promise<unknown>) =>
	promise.then(
		() => null,
		(e: unknown) => (e instanceof ConvexError ? (e.data as Record<string, unknown>) : String(e))
	);

describe('slugFor', () => {
	test('makes an address from any name', () => {
		expect(slugFor('Alder & Oak')).toBe('alder-and-oak');
		expect(slugFor('  Café Ñandú! ')).toBe('cafe-nandu');
		expect(slugFor('日本')).toBe('publisher');
	});
});

describe('apply', () => {
	test('makes a pending publisher, and the applicant isn’t a member yet', async () => {
		const { t, as, applicant } = await seed();
		const client = as('applicant');
		expect(await client.query(api.publishers.myApplication, {})).toEqual({ state: 'none' });

		const publisherId = await client.mutation(api.publishers.apply, {
			...form,
			name: '  Copper Pot ',
			website: 'https://copper.example',
			cadence: 'Monthly'
		});
		const publisher = await t.run((ctx) => ctx.db.get(publisherId));
		expect(publisher).toMatchObject({
			name: 'Copper Pot',
			slug: 'copper-pot',
			status: 'pending',
			appliedBy: applicant,
			createdBy: applicant,
			website: 'https://copper.example',
			cadence: 'Monthly'
		});
		expect(await client.query(api.publishers.myApplication, {})).toEqual({
			state: 'waiting',
			name: 'Copper Pot'
		});
		expect(await client.query(api.users.access, {})).toMatchObject({ publisherMember: false });
		// The studio stays shut until approval.
		expect(await refusal(client.query(api.studio.summary, { publisherId }))).toEqual({
			code: 'FORBIDDEN'
		});
	});

	test('only one application waits at a time', async () => {
		const { as } = await seed();
		await as('applicant').mutation(api.publishers.apply, form);
		expect(await refusal(as('applicant').mutation(api.publishers.apply, form))).toEqual({
			code: 'ALREADY_APPLIED'
		});
	});

	test('someone already part of a publisher can’t apply', async () => {
		const { as } = await seed();
		expect(await as('designer').query(api.publishers.myApplication, {})).toEqual({
			state: 'member'
		});
		expect(await refusal(as('designer').mutation(api.publishers.apply, form))).toEqual({
			code: 'ALREADY_PUBLISHER'
		});
	});

	test('a taken address gets a number', async () => {
		const { t, as } = await seed();
		const id = await as('applicant').mutation(api.publishers.apply, {
			...form,
			name: 'Alder & Oak'
		});
		expect((await t.run((ctx) => ctx.db.get(id)))?.slug).toBe('alder-and-oak-2');
	});

	test.each([
		[{ name: '   ' }, 'name'],
		[{ name: 'x'.repeat(81) }, 'name'],
		[{ description: '' }, 'description'],
		[{ category: 'Crypto' }, 'category'],
		[{ cadence: 'Hourly' }, 'cadence'],
		[{ website: 'http://copper.example' }, 'website'],
		[{ website: 'javascript:alert(1)' }, 'website']
	])('refuses %j', async (change, field) => {
		const { as } = await seed();
		expect(
			await refusal(as('applicant').mutation(api.publishers.apply, { ...form, ...change }))
		).toMatchObject({ code: 'INVALID', field });
	});

	test('needs someone signed in', async () => {
		const { t } = await seed();
		expect(await refusal(t.mutation(api.publishers.apply, form))).toEqual({
			code: 'UNAUTHENTICATED'
		});
	});

	test('is rate limited per person', async () => {
		const { t, as, applicant } = await seed();
		await t.run((ctx) =>
			ctx.db.insert('rateLimits', {
				key: `apply:${applicant}`,
				fullAt: Date.now() + rateLimits.apply.window
			})
		);
		expect(await refusal(as('applicant').mutation(api.publishers.apply, form))).toMatchObject({
			code: 'RATE_LIMITED',
			action: 'apply'
		});
	});
});

describe('reviewing an application', () => {
	const applied = async () => {
		const fixture = await seed();
		const publisherId: Id<'publishers'> = await fixture
			.as('applicant')
			.mutation(api.publishers.apply, form);
		return { ...fixture, publisherId };
	};

	test('approving makes the applicant its owner and opens the studio', async () => {
		const { t, as, applicant, publisherId } = await applied();
		await as('admin').mutation(api.admin.approve, { publisherId });
		const members = await t.run((ctx) =>
			ctx.db
				.query('publisherMemberships')
				.withIndex('by_publisher_user', (q) => q.eq('publisherId', publisherId))
				.collect()
		);
		expect(members).toMatchObject([{ userId: applicant, role: 'owner' }]);
		const client = as('applicant');
		expect(await client.query(api.users.access, {})).toMatchObject({ publisherMember: true });
		expect(await client.query(api.studio.summary, { publisherId })).toMatchObject({
			name: 'Copper Pot'
		});
		expect(await client.query(api.publishers.myApplication, {})).toEqual({ state: 'member' });
	});

	test('declining shows the reason, not the note, and they can apply again', async () => {
		const { t, as, publisherId } = await applied();
		await as('admin').mutation(api.admin.decline, {
			publisherId,
			reason: 'Other',
			note: 'Looks like a reseller'
		});
		const client = as('applicant');
		expect(await client.query(api.publishers.myApplication, {})).toEqual({
			state: 'declined',
			name: 'Copper Pot',
			reason: 'Other'
		});
		expect(await client.query(api.users.access, {})).toMatchObject({ publisherMember: false });
		const events = await t.run((ctx) => ctx.db.query('auditEvents').collect());
		expect(events).toMatchObject([{ action: 'publisher.declined', note: 'Looks like a reseller' }]);

		const again = await client.mutation(api.publishers.apply, form);
		expect((await t.run((ctx) => ctx.db.get(again)))?.slug).toBe('copper-pot-2');
		expect(await client.query(api.publishers.myApplication, {})).toMatchObject({
			state: 'waiting'
		});
	});

	test('only an admin can decline, and only an application waiting', async () => {
		const { as, publisherId, alderOak } = await applied();
		expect(
			await refusal(
				as('applicant').mutation(api.admin.decline, { publisherId, reason: 'Other', note: 'x' })
			)
		).toEqual({ code: 'FORBIDDEN' });
		expect(
			await refusal(
				as('admin').mutation(api.admin.decline, {
					publisherId: alderOak,
					reason: 'Impersonation'
				})
			)
		).toEqual({ code: 'WRONG_STATUS' });
		expect(
			await refusal(as('admin').mutation(api.admin.decline, { publisherId, reason: 'Other' }))
		).toEqual({ code: 'NOTE_REQUIRED' });
	});

	test('reinstating a declined application approves it, with its owner', async () => {
		const { as, publisherId } = await applied();
		const admin = as('admin');
		await admin.mutation(api.admin.decline, { publisherId, reason: 'Impersonation' });
		await admin.mutation(api.admin.reinstate, { publisherId });
		expect(await as('applicant').query(api.users.access, {})).toMatchObject({
			publisherMember: true
		});
	});

	test('a seeded publisher with no applicant gains no member on approval', async () => {
		const { t, as, designer } = await seed();
		const publisherId = await t.run((ctx) =>
			ctx.db.insert('publishers', {
				name: 'Paper Lantern',
				slug: 'paper-lantern',
				status: 'pending',
				category: 'Books',
				description: 'Books.',
				createdBy: designer
			})
		);
		await as('admin').mutation(api.admin.approve, { publisherId });
		const members = await t.run((ctx) =>
			ctx.db
				.query('publisherMemberships')
				.withIndex('by_publisher_user', (q) => q.eq('publisherId', publisherId))
				.collect()
		);
		expect(members).toEqual([]);
	});

	test('deleting an account removes an application still waiting, and exports it first', async () => {
		const { t, as, publisherId } = await applied();
		const data = await as('applicant').query(api.account.exportData, {});
		expect(data.applications).toMatchObject([
			{ publisher: 'Copper Pot', status: 'pending', description: 'Cookware that lasts.' }
		]);
		await as('applicant').mutation(api.account.deleteMine, {});
		expect(await t.run((ctx) => ctx.db.get(publisherId))).toBeNull();
	});
});
