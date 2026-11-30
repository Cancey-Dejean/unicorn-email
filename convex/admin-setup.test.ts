import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vite-plus/test';
import { internal } from './_generated/api';
import schema from './schema';
import { modules } from './test.setup';

async function seed() {
	const t = convexTest(schema, modules);
	const sam = await t.run((ctx) =>
		ctx.db.insert('users', {
			tokenIdentifier: 'clerk|sam',
			clerkId: 'sam',
			email: 'sam@example.com'
		})
	);
	return { t, sam };
}

const refusal = (code: string) => expect.objectContaining({ data: { code } });

describe('makeFirstSuperAdmin', () => {
	test('makes the person with that email the SuperAdmin', async () => {
		const { t, sam } = await seed();
		await t.mutation(internal.admin.makeFirstSuperAdmin, { email: 'sam@example.com' });
		const roles = await t.run((ctx) => ctx.db.query('platformRoles').collect());
		expect(roles).toMatchObject([{ userId: sam, role: 'superadmin' }]);
	});

	test('refuses once there is a SuperAdmin', async () => {
		const { t } = await seed();
		await t.mutation(internal.admin.makeFirstSuperAdmin, { email: 'sam@example.com' });
		await expect(
			t.mutation(internal.admin.makeFirstSuperAdmin, { email: 'sam@example.com' })
		).rejects.toEqual(refusal('ALREADY_SET_UP'));
	});

	test('refuses an email nobody has signed in with', async () => {
		const { t } = await seed();
		await expect(
			t.mutation(internal.admin.makeFirstSuperAdmin, { email: 'new@example.com' })
		).rejects.toEqual(refusal('NOT_FOUND'));
	});

	test('refuses an email two people share', async () => {
		const { t } = await seed();
		await t.run((ctx) =>
			ctx.db.insert('users', {
				tokenIdentifier: 'clerk|sam2',
				clerkId: 'sam2',
				email: 'sam@example.com'
			})
		);
		await expect(
			t.mutation(internal.admin.makeFirstSuperAdmin, { email: 'sam@example.com' })
		).rejects.toEqual(refusal('NOT_FOUND'));
	});
});
