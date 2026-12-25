import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { Webhook } from 'svix';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api } from './_generated/api';
import type { ClerkUser } from './lib/clerk';
import schema from './schema';
import { modules } from './test.setup';

const secret = `whsec_${btoa('a test signing secret for Clerk')}`;
const issuer = 'https://example.clerk.accounts.dev';

beforeEach(() => {
	vi.stubEnv('CLERK_WEBHOOK_SECRET', secret);
	vi.stubEnv('CLERK_JWT_ISSUER_DOMAIN', issuer);
});
afterEach(() => {
	vi.unstubAllEnvs();
});

function clerkUser(overrides: Partial<ClerkUser> = {}): ClerkUser {
	return {
		id: 'user_1',
		first_name: 'Ada',
		last_name: 'Lovelace',
		username: null,
		image_url: 'https://img.clerk.com/ada.png',
		primary_email_address_id: 'email_1',
		email_addresses: [
			{ id: 'email_0', email_address: 'old@example.com' },
			{ id: 'email_1', email_address: 'ada@example.com' }
		],
		...overrides
	};
}

/** A Clerk webhook request, signed with `signingSecret` the way Clerk (Svix) signs it. */
function webhook(type: string, data: ClerkUser, signingSecret = secret) {
	const body = JSON.stringify({ type, data, object: 'event' });
	const id = `msg_${crypto.randomUUID()}`;
	const timestamp = new Date();
	return {
		method: 'POST',
		body,
		headers: {
			'content-type': 'application/json',
			'svix-id': id,
			'svix-timestamp': String(Math.floor(timestamp.getTime() / 1000)),
			'svix-signature': new Webhook(signingSecret).sign(id, timestamp, body)
		}
	};
}

function setup() {
	const t = convexTest(schema, modules);
	const users = () => t.run((ctx) => ctx.db.query('users').collect());
	const post = (init: RequestInit) => t.fetch('/clerk-users-webhook', init);
	/** `t` signed in as Clerk user `clerkId`, as Convex sees a validated Clerk token. */
	const as = (clerkId: string, claims: Record<string, string> = {}) =>
		t.withIdentity({
			issuer,
			subject: clerkId,
			tokenIdentifier: `${issuer}|${clerkId}`,
			...claims
		});
	return { t, users, post, as };
}

describe('Clerk webhook', () => {
	test('user.created adds the user once, with the profile from Clerk', async () => {
		const { users, post } = setup();

		const response = await post(webhook('user.created', clerkUser()));

		expect(response.status).toBe(200);
		expect(await users()).toMatchObject([
			{
				clerkId: 'user_1',
				tokenIdentifier: `${issuer}|user_1`,
				email: 'ada@example.com',
				name: 'Ada Lovelace',
				imageUrl: 'https://img.clerk.com/ada.png'
			}
		]);
	});

	test('a redelivered user.created keeps one row', async () => {
		const { users, post } = setup();

		await post(webhook('user.created', clerkUser()));
		await post(webhook('user.created', clerkUser()));

		expect(await users()).toHaveLength(1);
	});

	test('user.updated changes the same row and drops fields Clerk no longer has', async () => {
		const { users, post } = setup();

		await post(webhook('user.created', clerkUser()));
		await post(
			webhook(
				'user.updated',
				clerkUser({ first_name: null, last_name: null, username: 'ada', image_url: '' })
			)
		);

		const [user] = await users();
		expect(await users()).toHaveLength(1);
		expect(user).toMatchObject({ clerkId: 'user_1', name: 'ada', email: 'ada@example.com' });
		expect(user).not.toHaveProperty('imageUrl');
	});

	test('the issuer from the environment loses a trailing slash', async () => {
		vi.stubEnv('CLERK_JWT_ISSUER_DOMAIN', `${issuer}/`);
		const { users, post } = setup();

		await post(webhook('user.created', clerkUser()));

		expect(await users()).toMatchObject([{ tokenIdentifier: `${issuer}|user_1` }]);
	});

	test('rejects a request without a signature', async () => {
		const { users, post } = setup();
		const { headers, ...unsigned } = webhook('user.created', clerkUser());

		const response = await post({
			...unsigned,
			headers: { 'content-type': headers['content-type'] }
		});

		expect(response.status).toBe(400);
		expect(await users()).toEqual([]);
	});

	test('rejects a request signed with another secret', async () => {
		const { users, post } = setup();
		const forged = webhook('user.created', clerkUser(), `whsec_${btoa('someone else')}`);

		expect((await post(forged)).status).toBe(400);
		expect(await users()).toEqual([]);
	});

	test('rejects a signed request whose body was changed', async () => {
		const { users, post } = setup();
		const signed = webhook('user.created', clerkUser());
		const tampered = { ...signed, body: signed.body.replace('user_1', 'user_2') };

		expect((await post(tampered)).status).toBe(400);
		expect(await users()).toEqual([]);
	});

	test('user.deleted erases the person and keeps the empty row', async () => {
		const { users, post } = setup();

		await post(webhook('user.created', clerkUser()));
		const response = await post(webhook('user.deleted', clerkUser()));

		expect(response.status).toBe(200);
		const [user, ...others] = await users();
		expect(others).toEqual([]);
		expect(user.clerkId).toMatch(/^deleted\|/);
		expect(user.email).toBeUndefined();
		expect(user.name).toBeUndefined();
	});

	test('user.deleted for someone unknown changes nothing', async () => {
		const { users, post } = setup();
		const response = await post(webhook('user.deleted', clerkUser()));
		expect(response.status).toBe(200);
		expect(await users()).toEqual([]);
	});
});

describe('ensureUser', () => {
	test('creates the caller from their token when the webhook has not arrived', async () => {
		const { users, as } = setup();

		const id = await as('user_1', { email: 'ada@example.com' }).mutation(api.users.ensureUser, {});

		expect(await users()).toMatchObject([
			{ _id: id, clerkId: 'user_1', tokenIdentifier: `${issuer}|user_1`, email: 'ada@example.com' }
		]);
	});

	test('returns the row the webhook created, keeping its profile', async () => {
		const { users, post, as } = setup();

		await post(webhook('user.created', clerkUser()));
		await as('user_1').mutation(api.users.ensureUser, {});

		expect(await users()).toMatchObject([{ clerkId: 'user_1', name: 'Ada Lovelace' }]);
		expect(await users()).toHaveLength(1);
	});

	test('a webhook after ensureUser updates that row instead of adding one', async () => {
		const { users, post, as } = setup();

		await as('user_1').mutation(api.users.ensureUser, {});
		await post(webhook('user.created', clerkUser()));

		expect(await users()).toMatchObject([{ clerkId: 'user_1', name: 'Ada Lovelace' }]);
		expect(await users()).toHaveLength(1);
	});

	test("takes the token's identifier when the webhook's guess differs", async () => {
		vi.stubEnv('CLERK_JWT_ISSUER_DOMAIN', 'https://wrong.clerk.accounts.dev');
		const { users, post, as } = setup();

		await post(webhook('user.created', clerkUser()));
		await as('user_1').mutation(api.users.ensureUser, {});

		expect(await users()).toMatchObject([{ tokenIdentifier: `${issuer}|user_1` }]);
		expect(await users()).toHaveLength(1);
	});

	test('rejects a request without a token', async () => {
		const { t } = setup();

		const error = await t.mutation(api.users.ensureUser, {}).catch((e: unknown) => e);

		expect(error).toBeInstanceOf(ConvexError);
		expect((error as ConvexError<{ code: string }>).data.code).toBe('UNAUTHENTICATED');
	});
});

describe('access', () => {
	async function withRoles() {
		const { t, as } = setup();
		await t.run(async (ctx) => {
			const user = (clerkId: string) =>
				ctx.db.insert('users', { tokenIdentifier: `${issuer}|${clerkId}`, clerkId });
			const admin = await user('admin');
			const designer = await user('designer');
			await user('subscriber');
			const publisherId = await ctx.db.insert('publishers', {
				name: 'Alder & Oak',
				slug: 'alder-oak',
				status: 'approved',
				category: 'Home',
				description: 'Solid wood furniture.',
				createdBy: designer
			});
			await ctx.db.insert('publisherMemberships', { publisherId, userId: designer, role: 'owner' });
			await ctx.db.insert('platformRoles', { userId: admin, role: 'superadmin' });
		});
		return { t, as };
	}

	test.each([
		[
			'admin',
			{ superAdmin: true, siteModerator: false, publisherMember: false, brandModerator: false }
		],
		[
			'designer',
			{ superAdmin: false, siteModerator: false, publisherMember: true, brandModerator: true }
		],
		[
			'subscriber',
			{ superAdmin: false, siteModerator: false, publisherMember: false, brandModerator: false }
		],
		[
			'not-synced-yet',
			{ superAdmin: false, siteModerator: false, publisherMember: false, brandModerator: false }
		]
	])('%s', async (clerkId, expected) => {
		const { as } = await withRoles();
		expect(await as(clerkId).query(api.users.access, {})).toEqual(expected);
	});

	test('ignores a role claimed in the token', async () => {
		const { as } = await withRoles();
		const result = await as('subscriber', { role: 'superadmin' }).query(api.users.access, {});
		expect(result.superAdmin).toBe(false);
	});

	test('rejects a request without a token', async () => {
		const { t } = await withRoles();
		const error = await t.query(api.users.access, {}).catch((e: unknown) => e);
		expect((error as ConvexError<{ code: string }>).data.code).toBe('UNAUTHENTICATED');
	});
});
