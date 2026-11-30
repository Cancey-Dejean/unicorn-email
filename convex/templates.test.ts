import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Id } from './_generated/dataModel';
import schema from './schema';
import { starters } from './lib/starters';
import { maxManifestComponents } from './lib/interactive/manifest';
import { maxDraftManifestLength, maxPastPromotions, maxSourceLength } from './lib/templateLimits';
import { publishRevision, storeArtifact } from './promotions';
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

/** The first page of a template's history, newest first. */
async function historyOf(
	who: ReturnType<Awaited<ReturnType<typeof seed>>['as']>,
	templateId: Id<'templates'>
) {
	const result = await who.query(api.templates.history, {
		templateId,
		paginationOpts: { numItems: 50, cursor: null }
	});
	return result.page;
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
		expect(await historyOf(owner, templateId)).toMatchObject([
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
		expect(await historyOf(owner, templateId)).toHaveLength(2);
	});

	test('save records the working copy in the history with its note', async () => {
		const { owner, templateId } = await withTemplate();
		expect(await historyOf(owner, templateId)).toMatchObject([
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
		expect(await historyOf(owner, templateId)).toHaveLength(2);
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

describe('history', () => {
	test('comes a page at a time, newest first', async () => {
		const { t, owner, templateId } = await withTemplate();
		await t.run(async (ctx) => {
			const template = (await ctx.db.get(templateId))!;
			const createdBy = template.updatedBy;
			for (let number = 3; number <= 60; number++) {
				await ctx.db.insert('templateRevisions', {
					templateId,
					publisherId: template.publisherId,
					number,
					version: template.version,
					html: template.html,
					css: template.css,
					note: `Version ${number}`,
					createdBy
				});
			}
		});

		const first = await owner.query(api.templates.history, {
			templateId,
			paginationOpts: { numItems: 50, cursor: null }
		});
		expect(first.page).toHaveLength(50);
		expect(first.page[0].number).toBe(60);
		expect(first.isDone).toBe(false);

		const rest = await owner.query(api.templates.history, {
			templateId,
			paginationOpts: { numItems: 50, cursor: first.continueCursor }
		});
		expect(rest.page.map((r) => r.number)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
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
		const [, firstDraft] = await historyOf(owner, templateId);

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
		expect(await historyOf(owner, templateId)).toMatchObject([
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
		const [latest] = await historyOf(owner, templateId);
		const result = await owner.mutation(api.templates.restore, {
			templateId,
			revisionId: latest._id,
			expectedVersion: 1
		});
		expect(result.status).toBe('conflict');
	});

	test('restoring a copy of what is already there adds no revision', async () => {
		const { owner, templateId } = await withTemplate();
		const [latest] = await historyOf(owner, templateId);

		const result = await owner.mutation(api.templates.restore, {
			templateId,
			revisionId: latest._id,
			expectedVersion: 2
		});

		expect(result).toEqual({ status: 'saved', version: 2 });
		expect(await historyOf(owner, templateId)).toHaveLength(2);
	});

	test('a revision of another template is not found', async () => {
		const { as, alderOak, owner, templateId } = await withTemplate();
		const otherId = await as('owner').mutation(api.templates.create, {
			publisherId: alderOak,
			name: 'Other'
		});
		const [otherRevision] = await historyOf(owner, otherId);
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
		expect(await historyOf(owner, copyId)).toMatchObject([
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
		expect(await historyOf(owner, started.templateId)).toMatchObject([
			{ note: 'Started from “Seasonal collection”' }
		]);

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
		const revisionId = (await historyOf(owner, templateId))[0]._id;
		// A real ID from another table is no template either.
		expect(await errorCode(owner.query(api.templates.get, { templateId: revisionId }))).toBe(
			'NOT_FOUND'
		);
	});
});

describe('cross-publisher access', () => {
	test("another publisher's designer is denied every function", async () => {
		const { as, alderOak, owner, templateId } = await withTemplate();
		const [latest] = await historyOf(owner, templateId);

		for (const who of ['other-designer', 'subscriber']) {
			const outsider = as(who);
			const denied = [
				outsider.query(api.templates.gallery, { publisherId: alderOak }),
				outsider.query(api.templates.get, { templateId }),
				historyOf(outsider, templateId),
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

describe('starting a promotion (issue 70)', () => {
	const draftOf = async (t: Awaited<ReturnType<typeof seed>>['t'], templateId: Id<'templates'>) =>
		(await t.run((ctx) => ctx.db.get(templateId)))!;

	test('from a starter, a template, a past promotion or nothing, each as a copy', async () => {
		const { t, owner, alderOak, templateId } = await withTemplate();
		const fromStarter = await owner.mutation(api.templates.start, {
			publisherId: alderOak,
			title: 'Spring launch',
			from: { kind: 'starter', starterId: starters[0]!.id }
		});
		expect(await draftOf(t, fromStarter.templateId)).toMatchObject({
			name: 'Spring launch',
			html: starters[0]!.html,
			css: starters[0]!.css,
			promotionId: fromStarter.promotionId
		});

		const fromTemplate = await owner.mutation(api.templates.start, {
			publisherId: alderOak,
			title: 'Autumn again',
			from: { kind: 'template', templateId }
		});
		expect(await draftOf(t, fromTemplate.templateId)).toMatchObject({
			html: '<h1>Autumn</h1>',
			startedFrom: templateId
		});

		const fromPromotion = await owner.mutation(api.templates.start, {
			publisherId: alderOak,
			title: 'Spring launch, second go',
			from: { kind: 'promotion', promotionId: fromStarter.promotionId }
		});
		expect((await draftOf(t, fromPromotion.templateId)).html).toBe(starters[0]!.html);

		const blank = await owner.mutation(api.templates.start, {
			publisherId: alderOak,
			title: 'From nothing',
			from: { kind: 'blank' }
		});
		expect(await draftOf(t, blank.templateId)).toMatchObject({ html: '', css: '' });
		expect((await historyOf(owner, blank.templateId)).map((r) => r.note)).toEqual([
			'Started blank'
		]);
	});

	test('never from another publisher’s template or promotion, or an unknown starter', async () => {
		const { as, owner, alderOak, birchLane, templateId } = await withTemplate();
		const other = as('other-designer');
		expect(
			await errorCode(
				other.mutation(api.templates.start, {
					publisherId: birchLane,
					title: 'Taken',
					from: { kind: 'template', templateId }
				})
			)
		).toBe('NOT_FOUND');
		const { promotionId } = await owner.mutation(api.templates.start, {
			publisherId: alderOak,
			title: 'Ours',
			from: { kind: 'blank' }
		});
		expect(
			await errorCode(
				other.mutation(api.templates.start, {
					publisherId: birchLane,
					title: 'Taken',
					from: { kind: 'promotion', promotionId }
				})
			)
		).toBe('NOT_FOUND');
		expect(
			await errorCode(
				owner.mutation(api.templates.start, {
					publisherId: alderOak,
					title: 'Nope',
					from: { kind: 'starter', starterId: 'nope' }
				})
			)
		).toBe('NOT_FOUND');
		expect(
			await errorCode(
				as('subscriber').mutation(api.templates.start, {
					publisherId: alderOak,
					title: 'Nope',
					from: { kind: 'blank' }
				})
			)
		).toBe('FORBIDDEN');
	});

	test('past promotions are the published ones, newest first, members only', async () => {
		const { t, as, owner, alderOak } = await withTemplate();
		const start = (title: string) =>
			owner.mutation(api.templates.start, {
				publisherId: alderOak,
				title,
				from: { kind: 'blank' }
			});
		const draft = await start('Still a draft');
		const first = await start('First out');
		const second = await start('Second out');
		await t.run(async (ctx) => {
			for (const { promotionId } of [first, second]) {
				const artifactId = await storeArtifact(ctx, {
					publisherId: alderOak,
					html: '<p>x</p>',
					css: ''
				});
				await publishRevision(ctx, {
					promotionId,
					artifactId,
					title: 'x',
					preheader: '',
					publishedBy: (await ctx.db.query('users').first())!._id
				});
			}
		});
		const past = await owner.query(api.templates.pastPromotions, { publisherId: alderOak });
		expect(past.map((p) => p.title)).toEqual(['Second out', 'First out']);
		expect(past.map((p) => p._id)).not.toContain(draft.promotionId);
		expect(
			await errorCode(
				as('other-designer').query(api.templates.pastPromotions, { publisherId: alderOak })
			)
		).toBe('FORBIDDEN');
	});
});

test('past promotions stop at the most recent few', async () => {
	const { t, owner, alderOak } = await withTemplate();
	await t.run(async (ctx) => {
		const userId = (await ctx.db.query('users').first())!._id;
		for (let i = 0; i <= maxPastPromotions; i++) {
			const promotionId = await ctx.db.insert('promotions', {
				publisherId: alderOak,
				title: `Sent ${i}`,
				createdBy: userId,
				status: 'active'
			});
			await ctx.db.insert('templates', {
				publisherId: alderOak,
				name: `Sent ${i}`,
				promotionId,
				html: '',
				css: '',
				version: 1,
				createdBy: userId,
				updatedBy: userId,
				updatedAt: 0
			});
			const artifactId = await storeArtifact(ctx, {
				publisherId: alderOak,
				html: '<p>x</p>',
				css: ''
			});
			await publishRevision(ctx, {
				promotionId,
				artifactId,
				title: 'x',
				preheader: '',
				publishedBy: userId
			});
		}
	});
	const past = await owner.query(api.templates.pastPromotions, { publisherId: alderOak });
	expect(past).toHaveLength(maxPastPromotions);
	expect(past[0]?.title).toBe(`Sent ${maxPastPromotions}`);
});

describe('interactive drafts (issue 77)', () => {
	const countdown = {
		name: 'countdown',
		version: '1.0.0',
		props: { label: 'Sale ends in', endsAt: '2026-12-31T23:59:00Z' }
	};
	const interactive = {
		manifest: [countdown],
		fallbackHtml: '<p>Sale ends 31 December.</p>'
	};
	const slotted = '<h1>Winter</h1><unicorn-slot></unicorn-slot>';

	/** `withTemplate`, with the `interactivePromotions` flag on unless `flag` is false. */
	async function withFlag(flag = true) {
		const fixture = await withTemplate();
		if (flag) {
			await fixture.t.run((ctx) =>
				ctx.db.insert('featureFlags', { name: 'interactivePromotions', enabled: true })
			);
		}
		return fixture;
	}

	test('is refused while the flag is off, but making a draft static never is', async () => {
		const { owner, templateId } = await withFlag(false);
		const write = { templateId, html: slotted, css: '' };
		expect(
			await errorCode(
				owner.mutation(api.templates.autosave, { ...write, expectedVersion: 2, interactive })
			)
		).toBe('NOT_AVAILABLE');
		expect(
			await errorCode(
				owner.mutation(api.templates.save, {
					...write,
					expectedVersion: 2,
					interactive,
					note: 'Countdown'
				})
			)
		).toBe('NOT_AVAILABLE');
		expect(
			await owner.mutation(api.templates.autosave, {
				...write,
				expectedVersion: 2,
				interactive: null
			})
		).toEqual({ status: 'saved', version: 3 });
	});

	test('the editor is told whether interactive promotions are available', async () => {
		const off = await withFlag(false);
		expect(
			(await off.owner.query(api.templates.get, { templateId: off.templateId }))
				.interactiveAvailable
		).toBe(false);
		const on = await withFlag();
		expect(
			(await on.owner.query(api.templates.get, { templateId: on.templateId })).interactiveAvailable
		).toBe(true);
	});

	test('saving keeps the components and static version with the draft and its history', async () => {
		const { owner, templateId } = await withFlag();
		await owner.mutation(api.templates.save, {
			templateId,
			expectedVersion: 2,
			html: slotted,
			css: '',
			interactive,
			note: 'Countdown'
		});
		expect(await owner.query(api.templates.get, { templateId })).toMatchObject({
			html: slotted,
			interactive,
			version: 3
		});
		const [latest] = await historyOf(owner, templateId);
		expect(await owner.query(api.templates.revision, { revisionId: latest!._id })).toMatchObject({
			html: slotted,
			interactive
		});
	});

	test('a write that leaves it out keeps it; null makes the draft static', async () => {
		const { owner, templateId } = await withFlag();
		await owner.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 2,
			html: slotted,
			css: '',
			interactive
		});
		await owner.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 3,
			html: `${slotted}<p>More</p>`,
			css: ''
		});
		expect(await owner.query(api.templates.get, { templateId })).toMatchObject({
			version: 4,
			interactive
		});
		await owner.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 4,
			html: '<h1>Winter</h1>',
			css: '',
			interactive: null
		});
		const draft = await owner.query(api.templates.get, { templateId });
		expect(draft.version).toBe(5);
		expect(draft.interactive).toBeUndefined();
	});

	test('a conflict returns their components with their source', async () => {
		const { as, owner, templateId } = await withFlag();
		await owner.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 2,
			html: slotted,
			css: '',
			interactive
		});
		const result = await as('designer').mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 2,
			html: '<h1>Mine</h1>',
			css: '',
			interactive: null
		});
		expect(result).toMatchObject({
			status: 'conflict',
			theirs: { version: 3, html: slotted, interactive }
		});
	});

	test('restore brings a revision’s components back, and a static revision makes it static', async () => {
		const { owner, templateId } = await withFlag();
		await owner.mutation(api.templates.save, {
			templateId,
			expectedVersion: 2,
			html: slotted,
			css: '',
			interactive,
			note: 'Countdown'
		});
		const [countdownRevision, staticRevision] = await historyOf(owner, templateId);

		await owner.mutation(api.templates.restore, {
			templateId,
			revisionId: staticRevision!._id,
			expectedVersion: 3
		});
		const restored = await owner.query(api.templates.get, { templateId });
		expect(restored).toMatchObject({ html: '<h1>Autumn</h1>', version: 4 });
		expect(restored.interactive).toBeUndefined();

		await owner.mutation(api.templates.restore, {
			templateId,
			revisionId: countdownRevision!._id,
			expectedVersion: 4
		});
		expect(await owner.query(api.templates.get, { templateId })).toMatchObject({
			html: slotted,
			interactive,
			version: 5
		});
		// Restoring it again changes nothing, components included.
		expect(
			await owner.mutation(api.templates.restore, {
				templateId,
				revisionId: countdownRevision!._id,
				expectedVersion: 5
			})
		).toEqual({ status: 'saved', version: 5 });
		expect(await historyOf(owner, templateId)).toHaveLength(5);
	});

	test('duplicating or starting a promotion copies the components', async () => {
		const { owner, alderOak, templateId } = await withFlag();
		await owner.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 2,
			html: slotted,
			css: '',
			interactive
		});
		const copyId = await owner.mutation(api.templates.duplicate, { templateId });
		expect(await owner.query(api.templates.get, { templateId: copyId })).toMatchObject({
			interactive
		});
		const fromTemplate = await owner.mutation(api.templates.start, {
			publisherId: alderOak,
			title: 'Winter sale',
			from: { kind: 'template', templateId }
		});
		expect(
			await owner.query(api.templates.get, { templateId: fromTemplate.templateId })
		).toMatchObject({ interactive });
		const fromPromotion = await owner.mutation(api.templates.start, {
			publisherId: alderOak,
			title: 'Winter sale again',
			from: { kind: 'promotion', promotionId: fromTemplate.promotionId }
		});
		expect(
			await owner.query(api.templates.get, { templateId: fromPromotion.templateId })
		).toMatchObject({ interactive });
	});

	test('oversized parts are refused', async () => {
		const { owner, templateId } = await withFlag();
		const write = (parts: typeof interactive) =>
			errorCode(
				owner.mutation(api.templates.autosave, {
					templateId,
					expectedVersion: 2,
					html: slotted,
					css: '',
					interactive: parts
				})
			);
		expect(await write({ ...interactive, fallbackHtml: 'x'.repeat(maxSourceLength + 1) })).toBe(
			'TOO_LARGE'
		);
		expect(
			await write({
				...interactive,
				manifest: Array.from({ length: maxManifestComponents + 1 }, () => countdown)
			})
		).toBe('TOO_MANY_COMPONENTS');
		expect(
			await write({
				...interactive,
				manifest: [
					{ ...countdown, props: { ...countdown.props, label: 'x'.repeat(maxDraftManifestLength) } }
				]
			})
		).toBe('TOO_LARGE');
	});

	test('an interactive draft can’t be published or sent as a test yet', async () => {
		const { owner, alderOak } = await withFlag();
		const { templateId } = await owner.mutation(api.templates.start, {
			publisherId: alderOak,
			title: 'Winter sale',
			from: { kind: 'blank' }
		});
		await owner.mutation(api.templates.autosave, {
			templateId,
			expectedVersion: 1,
			html: slotted,
			css: '',
			interactive
		});
		const message = { templateId, version: 2, subject: 'Winter sale', preheader: '' };
		expect(
			await errorCode(
				owner.action(api.campaigns.publish, { ...message, idempotencyKey: 'winter-sale' })
			)
		).toBe('INTERACTIVE_NOT_SUPPORTED');
		expect(await errorCode(owner.action(api.campaigns.sendTest, message))).toBe(
			'INTERACTIVE_NOT_SUPPORTED'
		);
	});
});
