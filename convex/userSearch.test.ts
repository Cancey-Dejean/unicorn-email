import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import { matchesSearch, searchWords, userSearchText } from './lib/userSearch';
import schema from './schema';
import { modules } from './test.setup';

describe('user search text (issue 80)', () => {
	test('name and email as lowercase words', () => {
		expect(userSearchText('Hannah Okafor', 'hannah@alderandoak.com')).toBe(
			'hannah okafor hannah alderandoak com'
		);
		expect(userSearchText('Zoë O’Brien')).toBe('zoë o brien');
		expect(userSearchText(undefined, undefined)).toBeUndefined();
		expect(searchWords('  @. ')).toEqual([]);
	});

	test('every search word starts one of the words', () => {
		const user = { searchText: userSearchText('Hannah Okafor', 'hannah@alderandoak.com') };
		expect(matchesSearch(user, ['han', 'alder'])).toBe(true);
		expect(matchesSearch(user, ['annah'])).toBe(false);
		expect(matchesSearch({ searchText: undefined }, ['han'])).toBe(false);
	});
});

describe('users.backfillSearchText', () => {
	test('writes it for users made before it, and leaves deleted accounts out', async () => {
		const t = convexTest(schema, modules);
		await t.run(async (ctx) => {
			for (let n = 0; n < 3; n++) {
				await ctx.db.insert('users', {
					tokenIdentifier: `clerk|old${n}`,
					clerkId: `old${n}`,
					name: `Old Timer ${n}`,
					email: `old${n}@example.com`
				});
			}
			await ctx.db.insert('users', {
				tokenIdentifier: 'deleted|x',
				clerkId: 'deleted|x',
				deletedAt: 1
			});
		});
		expect(await t.mutation(internal.users.backfillSearchText, {})).toEqual({
			updated: 3,
			done: true
		});
		const users = await t.run((ctx) => ctx.db.query('users').collect());
		expect(users.map((u) => u.searchText)).toEqual([
			'old timer 0 old0 example com',
			'old timer 1 old1 example com',
			'old timer 2 old2 example com',
			undefined
		]);
		// Nothing left to do the second time.
		expect(await t.mutation(internal.users.backfillSearchText, {})).toEqual({
			updated: 0,
			done: true
		});
	});
});

describe('searchText is kept as users change', () => {
	test('ensureUser writes it, and deleting the account removes it', async () => {
		const t = convexTest(schema, modules);
		const asSam = t.withIdentity({
			issuer: 'clerk',
			subject: 'sam',
			tokenIdentifier: 'clerk|sam',
			name: 'Sam Lee',
			email: 'sam@example.com'
		});
		const id = await asSam.mutation(api.users.ensureUser, {});
		const read = () => t.run((ctx) => ctx.db.get(id));
		expect((await read())?.searchText).toBe('sam lee sam example com');
		await asSam.mutation(api.account.deleteMine, {});
		expect((await read())?.searchText).toBeUndefined();
	});
});
