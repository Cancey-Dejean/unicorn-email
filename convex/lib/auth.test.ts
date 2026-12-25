import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import schema from '../schema';
import { modules } from '../test.setup';
import { requirePublisherMember, requireSuperAdmin, requireUser } from './auth';

async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const publisher = (name: string, slug: string, createdBy: Awaited<ReturnType<typeof user>>) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Solid wood furniture.',
				createdBy
			});

		const ownerA = await user('owner-a');
		const designerA = await user('designer-a');
		const designerB = await user('designer-b');
		const subscriber = await user('subscriber');
		const admin = await user('admin');
		const publisherA = await publisher('Alder & Oak', 'alder-oak', ownerA);
		const publisherB = await publisher('Birch Lane', 'birch-lane', designerB);

		await ctx.db.insert('publisherMemberships', {
			publisherId: publisherA,
			userId: ownerA,
			role: 'owner'
		});
		await ctx.db.insert('publisherMemberships', {
			publisherId: publisherA,
			userId: designerA,
			role: 'designer'
		});
		await ctx.db.insert('publisherMemberships', {
			publisherId: publisherB,
			userId: designerB,
			role: 'designer'
		});
		await ctx.db.insert('platformRoles', { userId: admin, role: 'superadmin' });

		return { ownerA, designerA, designerB, subscriber, admin, publisherA, publisherB };
	});
	/** `t` signed in as the user with this Clerk ID, as Convex sees a validated Clerk token. */
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	return { t, as, ...ids };
}

/** The `code` of the auth error `promise` rejects with. */
async function errorCode(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string }>).data.code;
}

describe('requireUser', () => {
	test('returns the caller', async () => {
		const { as, subscriber } = await seed();
		const user = await as('subscriber').run((ctx) => requireUser(ctx));
		expect(user._id).toBe(subscriber);
	});

	test('rejects a request without a token', async () => {
		const { t } = await seed();
		expect(await errorCode(t.run((ctx) => requireUser(ctx)))).toBe('UNAUTHENTICATED');
	});

	test('rejects a valid token for a user not yet synced from Clerk', async () => {
		const { as } = await seed();
		expect(await errorCode(as('unknown').run((ctx) => requireUser(ctx)))).toBe('UNAUTHENTICATED');
	});
});

describe('requirePublisherMember', () => {
	test('allows a member of the publisher', async () => {
		const { as, designerA, publisherA } = await seed();
		const { user, membership } = await as('designer-a').run((ctx) =>
			requirePublisherMember(ctx, publisherA)
		);
		expect(user._id).toBe(designerA);
		expect(membership).toMatchObject({ publisherId: publisherA, role: 'designer' });
	});

	test('denies a designer of publisher A on publisher B', async () => {
		const { as, publisherB } = await seed();
		const result = as('designer-a').run((ctx) => requirePublisherMember(ctx, publisherB));
		expect(await errorCode(result)).toBe('FORBIDDEN');
	});

	test('denies a signed-in user with no membership', async () => {
		const { as, publisherA } = await seed();
		const result = as('subscriber').run((ctx) => requirePublisherMember(ctx, publisherA));
		expect(await errorCode(result)).toBe('FORBIDDEN');
	});

	test('denies a SuperAdmin who is not a member', async () => {
		const { as, publisherA } = await seed();
		const result = as('admin').run((ctx) => requirePublisherMember(ctx, publisherA));
		expect(await errorCode(result)).toBe('FORBIDDEN');
	});

	test('rejects a request without a token', async () => {
		const { t, publisherA } = await seed();
		const result = t.run((ctx) => requirePublisherMember(ctx, publisherA));
		expect(await errorCode(result)).toBe('UNAUTHENTICATED');
	});

	test('allows a member whose role is listed', async () => {
		const { as, publisherA } = await seed();
		const { membership } = await as('owner-a').run((ctx) =>
			requirePublisherMember(ctx, publisherA, ['owner'])
		);
		expect(membership.role).toBe('owner');
	});

	test('denies a member whose role is not listed', async () => {
		const { as, publisherA } = await seed();
		const result = as('designer-a').run((ctx) =>
			requirePublisherMember(ctx, publisherA, ['owner'])
		);
		expect(await errorCode(result)).toBe('FORBIDDEN');
	});
});

describe('requireSuperAdmin', () => {
	test('allows a SuperAdmin', async () => {
		const { as, admin } = await seed();
		const user = await as('admin').run((ctx) => requireSuperAdmin(ctx));
		expect(user._id).toBe(admin);
	});

	test('denies a publisher owner', async () => {
		const { as } = await seed();
		expect(await errorCode(as('owner-a').run((ctx) => requireSuperAdmin(ctx)))).toBe('FORBIDDEN');
	});

	test('denies a role claimed in the token', async () => {
		const { t } = await seed();
		const claimed = t.withIdentity({
			issuer: 'clerk',
			subject: 'subscriber',
			tokenIdentifier: 'clerk|subscriber',
			role: 'superadmin'
		});
		expect(await errorCode(claimed.run((ctx) => requireSuperAdmin(ctx)))).toBe('FORBIDDEN');
	});

	test('rejects a request without a token', async () => {
		const { t } = await seed();
		expect(await errorCode(t.run((ctx) => requireSuperAdmin(ctx)))).toBe('UNAUTHENTICATED');
	});
});

// Public functions are the ones a client can call: `query`, `mutation` and `action` from
// `_generated/server`, and `httpAction`. `internal*` functions are reachable only from other
// Convex functions, which have already checked the caller.
const sources = import.meta.glob<string>(
	['../**/*.ts', '!../**/*.test.ts', '!../**/*.d.ts', '!../_generated/**', '!../test.setup.ts'],
	{ query: '?raw', import: 'default', eager: true }
);
const publicFunction = /^export const (\w+) = (query|mutation|action|httpAction)\(/gm;
const helperCall = /\brequire(Identity|User|PublisherMember|(Recent)?(SuperAdmin|SiteModerator))\(/;
/** A function meant for anonymous callers says so, with the reason, in its body. */
const publicMarker = /\/\/ auth: public\b/;

test('every public function calls an authorization helper', () => {
	const unguarded: string[] = [];
	for (const [path, source] of Object.entries(sources)) {
		const starts = [...source.matchAll(publicFunction)];
		starts.forEach((match, i) => {
			const body = source.slice(match.index, starts[i + 1]?.index ?? source.length);
			if (!helperCall.test(body) && !publicMarker.test(body)) {
				unguarded.push(`${path.replace('../', 'convex/')}: ${match[1]}`);
			}
		});
	}
	expect(unguarded).toEqual([]);
});

test('the public-function check sees the files it should', () => {
	expect(Object.keys(sources)).toContain('../users.ts');
	expect(Object.keys(sources)).not.toContain('../lib/auth.test.ts');
});
