import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vite-plus/test';
import { api } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import type { ActivityFilter } from './lib/activity';
import schema from './schema';
import { modules } from './test.setup';

// A publisher's activity, read from the records its team, sends and decisions leave.

async function seed() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const user = (clerkId: string, name: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId, name });
		const owner = await user('owner', 'Maya');
		const designer = await user('designer', 'Ines');
		const admin = await user('admin', 'Site Admin');
		await user('stranger', 'Stranger');
		const publisher = (slug: string) =>
			ctx.db.insert('publishers', {
				name: slug,
				slug,
				status: 'approved',
				category: 'Home',
				description: 'Furniture.',
				createdBy: owner,
				appliedBy: owner
			});
		const publisherId = await publisher('alder-oak');
		const otherId = await publisher('other');
		await ctx.db.insert('publisherMemberships', { publisherId, userId: owner, role: 'owner' });
		await ctx.db.insert('publisherMemberships', {
			publisherId,
			userId: designer,
			role: 'designer'
		});
		return { owner, designer, admin, publisherId, otherId };
	});
	const list = (clerkId: string, show: ActivityFilter = 'all', limit = 30) =>
		t
			.withIdentity({ issuer: 'clerk', subject: clerkId, tokenIdentifier: `clerk|${clerkId}` })
			.query(api.activity.list, { publisherId: ids.publisherId, show, limit });
	const promotion = (createdBy: Id<'users'>, title: string, publisherId = ids.publisherId) =>
		t.run((ctx) =>
			ctx.db.insert('promotions', { publisherId, title, createdBy, status: 'active' })
		);
	return { t, list, promotion, ...ids };
}

type Fixture = Awaited<ReturnType<typeof seed>>;

/** A send of a new promotion, with a revision by whoever is given. */
async function send(
	{ t, publisherId }: Fixture,
	promotionId: Id<'promotions'>,
	createdBy: Id<'users'>,
	fields: Partial<Doc<'campaigns'>> = {},
	updatedBy?: Id<'users'>
) {
	await t.run(async (ctx) => {
		const artifactId = await ctx.db.insert('renderArtifacts', {
			publisherId,
			html: '<p>Sale</p>',
			css: '',
			contentHash: 'hash',
			byteSize: 11
		});
		const revision = (publishedBy: Id<'users'>, number: number) =>
			ctx.db.insert('publicationRevisions', {
				promotionId,
				publisherId,
				number,
				title: 'Sale',
				preheader: '',
				artifactId,
				publishedBy,
				publishedAt: Date.now()
			});
		await ctx.db.insert('campaigns', {
			publisherId,
			promotionId,
			revisionId: await revision(createdBy, 1),
			createdBy,
			status: 'published',
			idempotencyKey: promotionId,
			audience: 0,
			delivered: 0,
			startedAt: Date.now(),
			...(updatedBy
				? { update: { revisionId: await revision(updatedBy, 2), at: Date.now() + 5 } }
				: {}),
			...fields
		});
	});
}

const actions = (result: { lines: { action: string }[] }) => result.lines.map((l) => l.action);

describe('activity.list', () => {
	test('is for members only', async () => {
		const { list } = await seed();
		await expect(list('stranger')).rejects.toThrow();
		await expect(list('admin')).rejects.toThrow();
	});

	test('names who sent a promotion, and nobody when it went out by itself', async () => {
		const f = await seed();
		const now = await f.promotion(f.designer, 'Sale');
		await send(f, now, f.designer, { delivered: 41 });
		const later = await f.promotion(f.designer, 'Later');
		const due = Date.now() + 60_000;
		await send(f, later, f.designer, { delivered: 7, scheduledFor: due, startedAt: due });

		const { lines } = await f.list('owner', 'promotions');
		const sent = lines.filter((l) => l.action === 'send.published');
		expect(sent).toMatchObject([
			{ target: 'Later', delivered: 7, reportId: later, you: false },
			{ target: 'Sale', delivered: 41, reportId: now, actor: 'Ines', you: false }
		]);
		expect(sent[0].actor).toBeUndefined();
		expect(lines.find((l) => l.action === 'send.scheduled')).toMatchObject({ actor: 'Ines', due });
		// Newest first.
		expect(lines.map((l) => l.at)).toEqual(lines.map((l) => l.at).toSorted((a, b) => b - a));
	});

	test('rounds the followers of a send by topic', async () => {
		const f = await seed();
		const promotionId = await f.promotion(f.owner, 'Sale');
		await send(f, promotionId, f.owner, { delivered: 47, topics: [] });
		const { lines } = await f.list('owner', 'promotions');
		expect(lines.find((l) => l.action === 'send.published')?.delivered).toBe(40);
	});

	test('a send waiting, rejected or called off never shows as sent', async () => {
		const f = await seed();
		const cases = [
			['review', { held: true }],
			['rejected', { held: true }],
			['scheduled', { scheduledFor: Date.now() + 60_000 }],
			['canceled', { scheduledFor: Date.now() + 60_000, finishedAt: Date.now() }],
			['failed', {}]
		] as const;
		for (const [status, fields] of cases) {
			await send(f, await f.promotion(f.owner, status), f.owner, { status, ...fields });
		}
		const { lines } = await f.list('owner', 'promotions');
		expect(actions({ lines })).not.toContain('send.published');
		expect(lines.filter((l) => l.action === 'send.submitted')).toHaveLength(2);
		const canceled = lines.filter((l) => l.action === 'send.canceled');
		expect(canceled).toMatchObject([{ target: 'canceled' }]);
		expect(canceled[0].actor).toBeUndefined();
	});

	test('credits an update to whoever made it', async () => {
		const f = await seed();
		await send(f, await f.promotion(f.owner, 'Sale'), f.owner, {}, f.designer);
		const { lines } = await f.list('designer', 'yours');
		expect(lines).toMatchObject([{ action: 'promotion.updated', actor: 'Ines', you: true }]);
	});

	test('shows invites only to those who can send them', async () => {
		const f = await seed();
		await f.t.run(async (ctx) => {
			const event = { publisherId: f.publisherId, role: 'designer' as const };
			await ctx.db.insert('teamEvents', {
				...event,
				actorId: f.owner,
				action: 'invited',
				email: 'june@example.com'
			});
			await ctx.db.insert('teamEvents', {
				...event,
				actorId: f.designer,
				userId: f.designer,
				action: 'joined'
			});
		});
		expect((await f.list('owner', 'team')).lines).toMatchObject([
			{ action: 'joined', actor: 'Ines' },
			{ action: 'invited', actor: 'Maya', target: 'june@example.com', you: true }
		]);
		const designer = await f.list('designer');
		expect(actions(designer)).toContain('joined');
		expect(JSON.stringify(designer)).not.toContain('june@example.com');
	});

	test('gives decisions with their reason, but never the admin, their note or the queue', async () => {
		const f = await seed();
		const promotionId = await f.promotion(f.owner, 'Sale');
		await f.t.run(async (ctx) => {
			const event = { actorId: f.admin, publisherId: f.publisherId, promotionId };
			await ctx.db.insert('auditEvents', { ...event, action: 'promotion.kept' });
			await ctx.db.insert('auditEvents', {
				...event,
				action: 'promotion.removed',
				reason: 'Misleading offer',
				note: 'Private note'
			});
		});
		const result = await f.list('designer', 'decisions');
		expect(actions(result)).toEqual(['promotion.removed', 'publisher.applied']);
		expect(result.lines[0]).toMatchObject({ target: 'Sale', reason: 'Misleading offer' });
		expect(result.lines[0].actor).toBeUndefined();
		expect(JSON.stringify(result)).not.toMatch(/Private note|Site Admin/);
	});

	test('keeps to its own publisher, and says when there is more', async () => {
		const f = await seed();
		await f.promotion(f.owner, 'Elsewhere', f.otherId);
		for (const title of ['One', 'Two', 'Three']) await f.promotion(f.owner, title);
		const some = await f.list('owner', 'promotions', 2);
		expect(some.more).toBe(true);
		expect(some.lines).toHaveLength(2);
		const every = await f.list('owner', 'promotions', 3);
		expect(every.more).toBe(false);
		expect(every.lines.map((l) => l.target)).not.toContain('Elsewhere');
	});
});
