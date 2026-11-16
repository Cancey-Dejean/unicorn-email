import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import { maxSnippetLength } from './lib/templateLimits';
import schema from './schema';
import { modules } from './test.setup';

/** Alder & Oak with a designer, Birch Lane with its own. */
async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const designer = await user('designer');
		const other = await user('other');
		const publisher = (name: string, slug: string, createdBy: typeof designer) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Test.',
				createdBy
			});
		const alderOak = await publisher('Alder & Oak', 'alder-oak', designer);
		const birchLane = await publisher('Birch Lane', 'birch-lane', other);
		await ctx.db.insert('publisherMemberships', {
			publisherId: alderOak,
			userId: designer,
			role: 'designer'
		});
		await ctx.db.insert('publisherMemberships', {
			publisherId: birchLane,
			userId: other,
			role: 'owner'
		});
		return { alderOak, birchLane };
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	return { t, as, designer: as('designer'), other: as('other'), ...ids };
}

async function errorCode(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string }>).data.code;
}

test('members save, list, rename and delete their publisher’s snippets', async () => {
	const { designer, alderOak } = await seed();
	const footer = await designer.mutation(api.snippets.create, {
		publisherId: alderOak,
		name: '  Footer ',
		html: '<p class="foot">Alder &amp; Oak</p>'
	});
	await designer.mutation(api.snippets.create, {
		publisherId: alderOak,
		name: 'Button',
		html: '<a href="https://example.com">Shop</a>'
	});
	expect(
		(await designer.query(api.snippets.list, { publisherId: alderOak })).map((s) => s.name)
	).toEqual(['Button', 'Footer']);
	await designer.mutation(api.snippets.rename, { snippetId: footer, name: 'Footer with address' });
	expect((await designer.query(api.snippets.list, { publisherId: alderOak }))[0]?.name).toBe(
		'Footer with address'
	);
	await designer.mutation(api.snippets.remove, { snippetId: footer });
	expect(await designer.query(api.snippets.list, { publisherId: alderOak })).toHaveLength(1);
});

test('another publisher’s members can’t see or change them', async () => {
	const { designer, other, alderOak } = await seed();
	const snippetId = await designer.mutation(api.snippets.create, {
		publisherId: alderOak,
		name: 'Footer',
		html: '<p>x</p>'
	});
	expect(await errorCode(other.query(api.snippets.list, { publisherId: alderOak }))).toBe(
		'FORBIDDEN'
	);
	expect(await errorCode(other.mutation(api.snippets.rename, { snippetId, name: 'Mine' }))).toBe(
		'FORBIDDEN'
	);
	expect(await errorCode(other.mutation(api.snippets.remove, { snippetId }))).toBe('FORBIDDEN');
	expect(
		await errorCode(
			other.mutation(api.snippets.create, { publisherId: alderOak, name: 'x', html: 'x' })
		)
	).toBe('FORBIDDEN');
});

test('a snippet needs a name and some HTML, within the limits', async () => {
	const { designer, alderOak } = await seed();
	const create = (name: string, html: string) =>
		designer.mutation(api.snippets.create, { publisherId: alderOak, name, html });
	expect(await errorCode(create(' ', '<p>x</p>'))).toBe('INVALID_NAME');
	expect(await errorCode(create('Empty', '  '))).toBe('INVALID_HTML');
	expect(await errorCode(create('Huge', 'x'.repeat(maxSnippetLength + 1)))).toBe('INVALID_HTML');
});
