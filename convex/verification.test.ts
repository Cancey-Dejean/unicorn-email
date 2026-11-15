import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, describe, expect, test, vi } from 'vite-plus/test';
import { api } from './_generated/api';
import { domainOf, htmlHasToken, metaTag, recordValue, txtHasToken } from './lib/verification';
import schema from './schema';
import { modules } from './test.setup';

/** A SuperAdmin, and Alder & Oak (approved, with a website) with an owner and a designer. */
async function seed(website: string | null = 'https://www.alderandoak.com/shop') {
	const t = convexTest(schema, modules);
	const publisherId = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const admin = await user('admin');
		const owner = await user('owner');
		const designer = await user('designer');
		await user('stranger');
		await ctx.db.insert('platformRoles', { userId: admin, role: 'superadmin' });
		const publisherId = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Furniture.',
			website: website ?? undefined,
			createdBy: owner
		});
		await ctx.db.insert('publisherMemberships', { publisherId, userId: owner, role: 'owner' });
		await ctx.db.insert('publisherMemberships', {
			publisherId,
			userId: designer,
			role: 'designer'
		});
		return publisherId;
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
	return { t, publisherId, owner: as('owner'), designer: as('designer'), admin: as('admin'), as };
}

async function errorCode(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string }>).data.code;
}

/** Answers DNS-over-HTTPS with `txt` and the home page with `html`. */
function stubLookups({ txt = [] as string[], html = '' } = {}) {
	const fetch = vi.fn(async (url: string) => {
		if (url.startsWith('https://cloudflare-dns.com/')) {
			return Response.json({ Answer: txt.map((data) => ({ type: 16, data: `"${data}"` })) });
		}
		return new Response(html, { headers: { 'content-type': 'text/html' } });
	});
	vi.stubGlobal('fetch', fetch);
	return fetch;
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('the helpers', () => {
	test('a website’s domain drops www and the path, and refuses what can’t be verified', () => {
		expect(domainOf('https://www.AlderAndOak.com/shop?x=1')).toBe('alderandoak.com');
		expect(domainOf('alderandoak.com')).toBe('alderandoak.com');
		expect(domainOf('http://shop.alderandoak.co.uk/')).toBe('shop.alderandoak.co.uk');
		for (const bad of [
			undefined,
			'',
			'localhost',
			'https://127.0.0.1',
			'https://alderandoak.com:8443',
			'ftp://alderandoak.com',
			'javascript:alert(1)',
			'https://intranet'
		]) {
			expect(domainOf(bad)).toBeNull();
		}
	});

	test('the TXT record is found among others, and when split into pieces', () => {
		const token = '8f3c2a91d7e44b0c';
		const answer = (...data: string[]) => ({
			Answer: data.map((d) => ({ type: 16, data: d }))
		});
		expect(txtHasToken(answer('"v=spf1 -all"', `"${recordValue(token)}"`), token)).toBe(true);
		expect(txtHasToken(answer('"unicorn-email-verify=8f3c" "2a91d7e44b0c"'), token)).toBe(true);
		expect(txtHasToken(answer(`"${recordValue('another')}"`), token)).toBe(false);
		expect(txtHasToken({ Status: 3 }, token)).toBe(false);
		expect(txtHasToken(null, token)).toBe(false);
	});

	test('the meta tag is found with its attributes in either order', () => {
		const token = '8f3c2a91d7e44b0c';
		expect(htmlHasToken(`<head>${metaTag(token)}</head>`, token)).toBe(true);
		expect(htmlHasToken(`<META content='${token}' NAME='unicorn-email-verify' />`, token)).toBe(
			true
		);
		expect(htmlHasToken(`<meta name="unicorn-email-verify" content="nope">`, token)).toBe(false);
		expect(htmlHasToken(`<p>unicorn-email-verify ${token}</p>`, token)).toBe(false);
	});
});

describe('asking', () => {
	test('an owner gets a code for the website’s domain; others can’t ask', async () => {
		const { publisherId, owner, designer, as } = await seed();
		expect(await errorCode(designer.mutation(api.verification.ask, { publisherId }))).toBe(
			'FORBIDDEN'
		);
		expect(await errorCode(as('stranger').query(api.verification.mine, { publisherId }))).toBe(
			'FORBIDDEN'
		);
		expect((await designer.query(api.verification.mine, { publisherId })).canAsk).toBe(false);

		await owner.mutation(api.verification.ask, { publisherId });
		const mine = await owner.query(api.verification.mine, { publisherId });
		expect(mine.canAsk).toBe(true);
		expect(mine.request).toMatchObject({ domain: 'alderandoak.com', status: 'waiting' });
		expect(mine.request?.token).toMatch(/^[0-9a-f]{16}$/);

		// Asking again keeps the code, so a record already added still counts.
		const token = mine.request?.token;
		await owner.mutation(api.verification.ask, { publisherId });
		expect((await owner.query(api.verification.mine, { publisherId })).request?.token).toBe(token);
	});

	test('a publisher without a website gives one; one that can’t be verified is refused', async () => {
		const { publisherId, owner } = await seed(null);
		expect(await errorCode(owner.mutation(api.verification.ask, { publisherId }))).toBe('INVALID');
		expect(
			await errorCode(
				owner.mutation(api.verification.ask, { publisherId, website: 'http://localhost:3000' })
			)
		).toBe('INVALID');
		await owner.mutation(api.verification.ask, { publisherId, website: 'birchlane.co' });
		const mine = await owner.query(api.verification.mine, { publisherId });
		expect(mine.website).toBe('https://birchlane.co');
		expect(mine.request?.domain).toBe('birchlane.co');
	});
});

describe('checking', () => {
	test('a missing record leaves it waiting; a found one goes to the queue', async () => {
		const { publisherId, owner, admin } = await seed();
		await owner.mutation(api.verification.ask, { publisherId });
		const { token } = (await owner.query(api.verification.mine, { publisherId })).request!;

		stubLookups({ txt: ['v=spf1 -all'] });
		expect(await owner.action(api.verification.check, { publisherId })).toEqual({ found: false });
		let mine = await owner.query(api.verification.mine, { publisherId });
		expect(mine.request?.status).toBe('waiting');
		expect(mine.request?.checkedAt).toBeTypeOf('number');
		expect(await admin.query(api.admin.queue, {})).toEqual([]);

		stubLookups({ html: `<html><head>${metaTag(token)}</head></html>` });
		expect(await owner.action(api.verification.check, { publisherId })).toEqual({ found: true });
		mine = await owner.query(api.verification.mine, { publisherId });
		expect(mine.request).toMatchObject({ status: 'found', foundBy: 'meta' });

		const [item] = await admin.query(api.admin.queue, {});
		expect(item).toMatchObject({
			kind: 'verification',
			publisherId,
			publisher: 'Alder & Oak',
			verification: { domain: 'alderandoak.com', foundBy: 'meta', sent: 0 }
		});
		expect(item.promotionId).toBeUndefined();
	});

	test('the TXT record is looked for first, on the domain', async () => {
		const { publisherId, owner } = await seed();
		await owner.mutation(api.verification.ask, { publisherId });
		const { token } = (await owner.query(api.verification.mine, { publisherId })).request!;
		const fetch = stubLookups({ txt: [recordValue(token)] });
		expect(await owner.action(api.verification.check, { publisherId })).toEqual({ found: true });
		expect(fetch).toHaveBeenCalledTimes(1);
		expect(fetch.mock.calls[0][0]).toContain('name=alderandoak.com&type=TXT');
		expect((await owner.query(api.verification.mine, { publisherId })).request?.foundBy).toBe(
			'dns'
		);
	});

	test('only an owner can check, and only a waiting request is looked up', async () => {
		const { publisherId, owner, designer } = await seed();
		const fetch = stubLookups();
		expect(await errorCode(designer.action(api.verification.check, { publisherId }))).toBe(
			'FORBIDDEN'
		);
		// Not asked yet: nothing to look for.
		expect(await owner.action(api.verification.check, { publisherId })).toEqual({ found: false });
		expect(fetch).not.toHaveBeenCalled();
	});
});

describe('deciding', () => {
	async function found() {
		const seeded = await seed();
		const { publisherId, owner } = seeded;
		await owner.mutation(api.verification.ask, { publisherId });
		const { token } = (await owner.query(api.verification.mine, { publisherId })).request!;
		stubLookups({ txt: [recordValue(token)] });
		await owner.action(api.verification.check, { publisherId });
		return { ...seeded, token };
	}

	test('verifying settles the request and empties the queue', async () => {
		const { publisherId, owner, admin } = await found();
		await admin.mutation(api.admin.verify, { publisherId });
		const mine = await owner.query(api.verification.mine, { publisherId });
		expect(mine.verifiedAt).toBeTypeOf('number');
		expect(mine.request?.status).toBe('verified');
		expect(await admin.query(api.admin.queue, {})).toEqual([]);
	});

	test('declining shows the reason, never the note; asking again starts over', async () => {
		const { publisherId, owner, admin, t, token } = await found();
		expect(
			await errorCode(
				owner.mutation(api.admin.declineVerification, { publisherId, reason: 'Impersonation' })
			)
		).toBe('FORBIDDEN');
		await admin.mutation(api.admin.declineVerification, {
			publisherId,
			reason: 'Impersonation',
			note: 'Lookalike of alder-oak.com'
		});
		const mine = await owner.query(api.verification.mine, { publisherId });
		expect(mine.request).toMatchObject({ status: 'declined', reason: 'Impersonation' });
		expect(JSON.stringify(mine)).not.toContain('Lookalike');
		expect(await admin.query(api.admin.queue, {})).toEqual([]);
		const events = await t.run((ctx) => ctx.db.query('auditEvents').collect());
		expect(events.map((e) => e.action)).toEqual(['verification.declined']);

		// Declining again, or a request that isn't found, is refused.
		expect(
			await errorCode(
				admin.mutation(api.admin.declineVerification, { publisherId, reason: 'Impersonation' })
			)
		).toBe('WRONG_STATUS');

		await owner.mutation(api.verification.ask, { publisherId });
		const again = await owner.query(api.verification.mine, { publisherId });
		expect(again.request).toMatchObject({ status: 'waiting', token });
		expect(again.request?.reason).toBeUndefined();
	});

	test('taking verification away lets them ask again from the start', async () => {
		const { publisherId, owner, admin } = await found();
		await admin.mutation(api.admin.verify, { publisherId });
		await admin.mutation(api.admin.unverify, { publisherId });
		const mine = await owner.query(api.verification.mine, { publisherId });
		expect(mine.verifiedAt).toBeUndefined();
		expect(mine.request).toBeNull();
	});
});
