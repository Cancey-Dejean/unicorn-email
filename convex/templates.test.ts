import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import schema from './schema';
import { maxSourceLength } from './lib/templateLimits';
import { modules } from './test.setup';

/** Alder & Oak with an owner and a designer, Birch Lane with its own designer, a subscriber. */
async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string, name: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId, name });
		const owner = await user('owner', 'Sam O.');
		const designer = await user('designer', 'Priya N.');
		const otherDesigner = await user('other-designer', 'Lee B.');
		await user('subscriber', 'Jordan L.');
		const publisher = (name: string, slug: string, createdBy: Id<'users'>) =>
			ctx.db.insert('publishers', {
				name,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Test publisher.',
				createdBy
			});
		const alderOak = await publisher('Alder & Oak', 'alder-oak', owner);
		const birchLane = await publisher('Birch Lane', 'birch-lane', otherDesigner);
		for (const [publisherId, userId, role] of [
			[alderOak, owner, 'owner'],
			[alderOak, designer, 'designer'],
			[birchLane, otherDesigner, 'designer']
		] as const) {
			await ctx.db.insert('publisherMemberships', { publisherId, userId, role });
		}
		return { alderOak, birchLane };
	});
	const as = (clerkId: string) =>
		t.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` });
	return { t, as, ...ids };
}

/** A gallery template for Alder & Oak with some content, saved by its owner. */
async function withTemplate() {
	const fixture = await seed();
	const owner = fixture.as('owner');
	const templateId = await owner.mutation(api.templates.create, {
		publisherId: fixture.alderOak,
		name: 'Seasonal collection'
	});
	await owner.mutation(api.templates.save, {
		templateId,
		expectedVersion: 1,
		html: '<h1>Autumn</h1>',
		css: 'h1{color:brown}',
		note: 'First draft'
	});
	return { ...fixture, owner, templateId };
}

/** The `code` of the error `promise` rejects with. */
async function errorCode(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string }>).data.code;
}

describe('saving', () => {
	test('a new template starts at version 1 with one revision', async () => {
		const { as, alderOak } = await seed();
		const owner = as('owner');
		const templateId = await owner.mutation(api.templates.create, {
			publisherId: alderOak,
			name: '  Sale announcement  '
		});

		expect(await owner.query(api.templates.get, { templateId })).toMatchObject({
			name: 'Sale announcement',
			html: '',
			version: 1,
			updatedByName: 'Sam O.'
		});
		expect(await owner.query(api.templates.history, { templateId })).toMatchObject([
			{ number: 1, note: 'Created', authorName: 'Sam O.' }
		]);
	});

	test('autosave writes the working copy without adding to the history', async () => {
		const { owner, templateId } = await withTemplate();

		const result = await owner.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 2,
			html: '<h1>Autumn sale</h1>',
			css: ''
		});

		expect(result).toEqual({ status: 'saved', version: 3 });
		expect(await owner.query(api.templates.get, { templateId })).toMatchObject({
			html: '<h1>Autumn sale</h1>',
			version: 3
		});
		expect(await owner.query(api.templates.history, { templateId })).toHaveLength(2);
	});

	test('save records the working copy in the history with its note', async () => {
		const { owner, templateId } = await withTemplate();
		expect(await owner.query(api.templates.history, { templateId })).toMatchObject([
			{ number: 2, note: 'First draft' },
			{ number: 1, note: 'Created' }
		]);
	});

	test('concurrent edits surface a conflict instead of overwriting', async () => {
		const { as, owner, templateId } = await withTemplate();
		const designer = as('designer');
		// Both opened the template at version 2; the owner saves first.
		await owner.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 2,
			html: '<h1>Owner’s headline</h1>',
			css: ''
		});

		const result = await designer.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 2,
			html: '<h1>Designer’s headline</h1>',
			css: ''
		});

		expect(result).toEqual({
			status: 'conflict',
			theirs: {
				version: 3,
				html: '<h1>Owner’s headline</h1>',
				css: '',
				updatedAt: expect.any(Number),
				updatedByName: 'Sam O.'
			}
		});
		expect(await owner.query(api.templates.get, { templateId })).toMatchObject({
			html: '<h1>Owner’s headline</h1>',
			version: 3
		});

		// Keep mine: save again on top of their version.
		expect(
			await designer.mutation(api.templates.autosave, {
				templateId,
				expectedVersion: 3,
				html: '<h1>Designer’s headline</h1>',
				css: ''
			})
		).toEqual({ status: 'saved', version: 4 });
	});

	test('a conflicting save adds nothing to the history', async () => {
		const { owner, templateId } = await withTemplate();
		const result = await owner.mutation(api.templates.save, {
			templateId,
			expectedVersion: 1,
			html: 'stale',
			css: '',
			note: 'Stale'
		});
		expect(result.status).toBe('conflict');
		expect(await owner.query(api.templates.history, { templateId })).toHaveLength(2);
	});

	test('oversized source is refused', async () => {
		const { owner, templateId } = await withTemplate();
		expect(
			await errorCode(
				owner.mutation(api.templates.autosave, {
					templateId,
					expectedVersion: 2,
					html: 'x'.repeat(maxSourceLength + 1),
					css: ''
				})
			)
		).toBe('TOO_LARGE');
	});

	test('a blank name or note is refused', async () => {
		const { as, alderOak, owner, templateId } = await withTemplate();
		expect(
			await errorCode(
				as('owner').mutation(api.templates.create, { publisherId: alderOak, name: ' ' })
			)
		).toBe('INVALID');
		expect(
			await errorCode(
				owner.mutation(api.templates.save, {
					templateId,
					expectedVersion: 2,
					html: '',
					css: '',
					note: ''
				})
			)
		).toBe('INVALID');
	});
});

describe('restore', () => {
	test('creates a new revision and leaves the old ones as they were', async () => {
		const { owner, templateId } = await withTemplate();
		await owner.mutation(api.templates.save, {
			templateId,
			expectedVersion: 2,
			html: '<h1>Winter</h1>',
			css: '',
			note: 'Winter version'
		});
		const [, firstDraft] = await owner.query(api.templates.history, { templateId });

		const result = await owner.mutation(api.templates.restore, {
			templateId,
			revisionId: firstDraft._id,
			expectedVersion: 3
		});

		expect(result).toEqual({ status: 'saved', version: 4 });
		expect(await owner.query(api.templates.get, { templateId })).toMatchObject({
			html: '<h1>Autumn</h1>',
			css: 'h1{color:brown}'
		});
		expect(await owner.query(api.templates.history, { templateId })).toMatchObject([
			{ number: 4, note: 'Restored revision 2' },
			{ number: 3, note: 'Winter version' },
			{ number: 2, note: 'First draft' },
			{ number: 1, note: 'Created' }
		]);
		expect(await owner.query(api.templates.revision, { revisionId: firstDraft._id })).toEqual({
			number: 2,
			html: '<h1>Autumn</h1>',
			css: 'h1{color:brown}'
		});
	});

	test('is refused like a save when someone wrote since', async () => {
		const { owner, templateId } = await withTemplate();
		const [latest] = await owner.query(api.templates.history, { templateId });
		const result = await owner.mutation(api.templates.restore, {
			templateId,
			revisionId: latest._id,
			expectedVersion: 1
		});
		expect(result.status).toBe('conflict');
	});

	test('a revision of another template is not found', async () => {
		const { as, alderOak, owner, templateId } = await withTemplate();
		const otherId = await as('owner').mutation(api.templates.create, {
			publisherId: alderOak,
			name: 'Other'
		});
		const [otherRevision] = await owner.query(api.templates.history, { templateId: otherId });
		expect(
			await errorCode(
				owner.mutation(api.templates.restore, {
					templateId,
					revisionId: otherRevision._id,
					expectedVersion: 2
				})
			)
		).toBe('NOT_FOUND');
	});
});

describe('duplicate and start a promotion', () => {
	test('duplicate copies the working copy into a new gallery template', async () => {
		const { owner, alderOak, templateId } = await withTemplate();
		const copyId = await owner.mutation(api.templates.duplicate, { templateId });

		expect(await owner.query(api.templates.get, { templateId: copyId })).toMatchObject({
			name: 'Copy of Seasonal collection',
			html: '<h1>Autumn</h1>',
			version: 1
		});
		expect(await owner.query(api.templates.history, { templateId: copyId })).toMatchObject([
			{ note: 'Duplicated from “Seasonal collection”' }
		]);
		expect(
			(await owner.query(api.templates.gallery, { publisherId: alderOak })).map((t) => t.name)
		).toEqual(['Copy of Seasonal collection', 'Seasonal collection']);
	});

	test('a promotion gets its own draft, so editing it never changes the template', async () => {
		const { t, owner, alderOak, templateId } = await withTemplate();
		const started = await owner.mutation(api.templates.startPromotion, {
			templateId,
			title: 'Holiday gift guide'
		});

		const draft = await owner.query(api.templates.get, { templateId: started.templateId });
		expect(draft).toMatchObject({
			name: 'Holiday gift guide',
			promotionId: started.promotionId,
			html: '<h1>Autumn</h1>'
		});
		expect(await t.run((ctx) => ctx.db.get(started.promotionId))).toMatchObject({
			title: 'Holiday gift guide',
			publisherId: alderOak
		});
		expect(
			await owner.query(api.templates.history, { templateId: started.templateId })
		).toMatchObject([{ note: 'Started from “Seasonal collection”' }]);

		await owner.mutation(api.templates.autosave, {
			templateId: started.templateId,
			expectedVersion: draft.version,
			html: '<h1>Gifts</h1>',
			css: ''
		});
		expect(await owner.query(api.templates.get, { templateId })).toMatchObject({
			html: '<h1>Autumn</h1>'
		});
		// The gallery lists templates only, and counts the promotion started from this one.
		expect(await owner.query(api.templates.gallery, { publisherId: alderOak })).toMatchObject([
			{ name: 'Seasonal collection', usedIn: 1 }
		]);
	});

	test('a promotion can only be started from a gallery template', async () => {
		const { owner, templateId } = await withTemplate();
		const started = await owner.mutation(api.templates.startPromotion, {
			templateId,
			title: 'Holiday gift guide'
		});
		expect(
			await errorCode(
				owner.mutation(api.templates.startPromotion, {
					templateId: started.templateId,
					title: 'Again'
				})
			)
		).toBe('NOT_A_TEMPLATE');
	});
});

describe('rename and open', () => {
	test("renaming a promotion's draft renames the promotion and leaves the version alone", async () => {
		const { t, owner, templateId } = await withTemplate();
		const started = await owner.mutation(api.templates.startPromotion, {
			templateId,
			title: 'Holiday gift guide'
		});
		await owner.mutation(api.templates.rename, {
			templateId: started.templateId,
			name: '  Gift guide 2026  '
		});
		const draft = await owner.query(api.templates.get, { templateId: started.templateId });
		expect(draft).toMatchObject({ name: 'Gift guide 2026', version: 1 });
		const promotion = await t.run((ctx) => ctx.db.get(started.promotionId));
		expect(promotion?.title).toBe('Gift guide 2026');
		expect(await owner.query(api.templates.get, { templateId })).toMatchObject({
			name: 'Seasonal collection'
		});
		expect(await errorCode(owner.mutation(api.templates.rename, { templateId, name: ' ' }))).toBe(
			'INVALID'
		);
	});

	test('a malformed or unknown template ID is not found', async () => {
		const { owner, templateId } = await withTemplate();
		expect(await errorCode(owner.query(api.templates.get, { templateId: 'not-an-id' }))).toBe(
			'NOT_FOUND'
		);
		const revisionId = (await owner.query(api.templates.history, { templateId }))[0]._id;
		// A real ID from another table is no template either.
		expect(await errorCode(owner.query(api.templates.get, { templateId: revisionId }))).toBe(
			'NOT_FOUND'
		);
	});
});

describe('cross-publisher access', () => {
	test("another publisher's designer is denied every function", async () => {
		const { as, alderOak, owner, templateId } = await withTemplate();
		const [latest] = await owner.query(api.templates.history, { templateId });

		for (const who of ['other-designer', 'subscriber']) {
			const outsider = as(who);
			const denied = [
				outsider.query(api.templates.gallery, { publisherId: alderOak }),
				outsider.query(api.templates.get, { templateId }),
				outsider.query(api.templates.history, { templateId }),
				outsider.query(api.templates.revision, { revisionId: latest._id }),
				outsider.mutation(api.templates.create, { publisherId: alderOak, name: 'Mine now' }),
				outsider.mutation(api.templates.rename, { templateId, name: 'Mine now' }),
				outsider.mutation(api.templates.duplicate, { templateId }),
				outsider.mutation(api.templates.startPromotion, { templateId, title: 'Mine' }),
				outsider.mutation(api.templates.autosave, {
					templateId,
					expectedVersion: 2,
					html: 'x',
					css: ''
				}),
				outsider.mutation(api.templates.save, {
					templateId,
					expectedVersion: 2,
					html: 'x',
					css: '',
					note: 'x'
				}),
				outsider.mutation(api.templates.restore, {
					templateId,
					revisionId: latest._id,
					expectedVersion: 2
				})
			];
			for (const attempt of denied) expect(await errorCode(attempt)).toBe('FORBIDDEN');
		}

		expect(await owner.query(api.templates.get, { templateId })).toMatchObject({
			html: '<h1>Autumn</h1>',
			version: 2
		});
		expect(await owner.query(api.templates.gallery, { publisherId: alderOak })).toHaveLength(1);
	});

	test('a signed-out caller is unauthenticated', async () => {
		const { t, templateId } = await withTemplate();
		expect(await errorCode(t.query(api.templates.get, { templateId }))).toBe('UNAUTHENTICATED');
	});
});
