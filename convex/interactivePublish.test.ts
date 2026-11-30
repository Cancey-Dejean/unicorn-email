// Publishing and test-sending an interactive draft (ADR-004, issue 77): the checks it runs, and
// the two artifacts it stores.
import { convexTest } from 'convex-test';
import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { api, internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { tailwindImport } from './lib/tailwind';
import schema from './schema';
import { modules } from './test.setup';

beforeEach(() => {
	vi.useFakeTimers({ now: new Date('2026-11-30T12:00:00Z') });
});
afterEach(() => {
	vi.useRealTimers();
});

const countdown = {
	name: 'countdown',
	version: '1.0.0',
	props: {
		label: 'Sale ends in',
		endsAt: '2026-12-31T23:59:00Z',
		endedText: 'The sale has ended.'
	}
};
const slotted = '<h1>Winter</h1><unicorn-slot></unicorn-slot>';
const fallbackHtml = '<h1>Winter</h1><p>Sale ends 31 December.</p>';

/** Alder & Oak, verified, with a designer, one follower, and a promotion with an interactive draft. */
async function seed({ flag = true } = {}) {
	const t = convexTest(schema, modules);
	const alderOak = await t.run(async (ctx) => {
		const user = (clerkId: string) =>
			ctx.db.insert('users', { tokenIdentifier: `clerk|${clerkId}`, clerkId });
		const designer = await user('designer');
		const publisherId = await ctx.db.insert('publishers', {
			name: 'Alder & Oak',
			slug: 'alder-oak',
			status: 'approved',
			category: 'Home',
			description: 'Test publisher.',
			createdBy: designer,
			verifiedAt: 0
		});
		await ctx.db.insert('publisherMemberships', {
			publisherId,
			userId: designer,
			role: 'designer'
		});
		await ctx.db.insert('subscriptions', {
			subscriberId: await user('follower'),
			publisherId,
			consentedAt: 0,
			source: 'seed'
		});
		await ctx.db.insert('featureFlags', { name: 'interactivePromotions', enabled: true });
		return publisherId;
	});
	const designer = t.withIdentity({
		issuer: 'clerk',
		subject: 'designer',
		tokenIdentifier: 'clerk|designer',
		sid: 'sess_designer'
	});
	const galleryId = await designer.mutation(api.templates.create, {
		publisherId: alderOak,
		name: 'Seasonal'
	});
	const { templateId } = await designer.mutation(api.templates.startPromotion, {
		templateId: galleryId,
		title: 'Winter sale'
	});
	await designer.mutation(api.templates.autosave, {
		templateId,
		expectedVersion: 1,
		html: slotted,
		css: '',
		interactive: { manifest: [countdown], fallbackHtml }
	});
	if (!flag) await setFlag(t, false);
	return { t, designer, templateId };
}

type Fixture = Awaited<ReturnType<typeof seed>>;

const setFlag = (t: Fixture['t'], enabled: boolean) =>
	t.run(async (ctx) => {
		const row = (await ctx.db.query('featureFlags').first())!;
		await ctx.db.patch(row._id, { enabled });
	});

/** Replaces the saved draft as it is, without the studio's own checks, keeping its version. */
const setDraft = (
	t: Fixture['t'],
	templateId: Id<'templates'>,
	draft: {
		html?: string;
		css?: string;
		manifest?: readonly (typeof countdown)[];
		fallbackHtml?: string;
	}
) =>
	t.run(async (ctx) => {
		const template = (await ctx.db.get(templateId))!;
		await ctx.db.patch(templateId, {
			html: draft.html ?? template.html,
			css: draft.css ?? template.css,
			interactive: {
				manifest: [...(draft.manifest ?? template.interactive!.manifest)],
				fallbackHtml: draft.fallbackHtml ?? template.interactive!.fallbackHtml
			}
		});
	});

const message = (templateId: Id<'templates'>) => ({
	templateId,
	version: 2,
	subject: 'Winter sale',
	preheader: ''
});

async function errorData(promise: Promise<unknown>) {
	const error = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(ConvexError);
	return (error as ConvexError<{ code: string; blocking?: string[] }>).data;
}

const publish = (fixture: Fixture) =>
	fixture.designer.action(api.campaigns.publish, {
		...message(fixture.templateId),
		idempotencyKey: crypto.randomUUID()
	});

describe('publishing an interactive draft', () => {
	test('stores the static version and the interactive artifact, and links both', async () => {
		const fixture = await seed();
		const campaignId = await publish(fixture);
		const stored = await fixture.t.run(async (ctx) => {
			const campaign = (await ctx.db.get(campaignId))!;
			const revision = (await ctx.db.get(campaign.revisionId))!;
			return {
				fallback: (await ctx.db.get(revision.artifactId))!,
				interactive: revision.interactiveArtifactId
					? await ctx.db.get(revision.interactiveArtifactId)
					: null
			};
		});
		expect(stored.fallback.html).toContain('Sale ends 31 December.');
		expect(stored.fallback.html).not.toContain('unicorn-slot');
		expect(stored.fallback.manifest).toBeUndefined();
		expect(stored.interactive?.html).toContain('<unicorn-slot');
		expect(stored.interactive?.manifest).toEqual([countdown]);
	});

	test('a test send stores both too, on its test revision', async () => {
		const fixture = await seed();
		const deliveryId = await fixture.designer.action(
			api.campaigns.sendTest,
			message(fixture.templateId)
		);
		const revision = await fixture.t.run(async (ctx) => {
			const delivery = (await ctx.db.get(deliveryId))!;
			return (await ctx.db.get(delivery.revisionId))!;
		});
		expect(revision).toMatchObject({ test: true, number: 0 });
		expect(revision.interactiveArtifactId).toBeDefined();
	});

	test('the checks show Components and Static version, passing', async () => {
		const { t, templateId } = await seed();
		const checks = await t.action(internal.checks.forTemplate, { templateId });
		expect(checks.find((c) => c.id === 'components')).toMatchObject({
			level: 'pass',
			title: '1 component placed, 1 slot, every prop passes'
		});
		expect(checks.find((c) => c.id === 'static-version')).toMatchObject({
			level: 'pass',
			title: 'Written'
		});
		expect(checks.filter((c) => c.level === 'blocking')).toEqual([]);
	});

	test.each([
		['no components', { manifest: [], html: '<h1>Winter</h1>' }, 'components'],
		['a slot without a component', { manifest: [] }, 'components'],
		['a component without a slot', { html: '<h1>Winter</h1>' }, 'components'],
		[
			'a prop that fails its schema',
			{ manifest: [{ ...countdown, props: { ...countdown.props, endsAt: 'soon' } }] },
			'components'
		],
		['an empty static version', { fallbackHtml: '  ' }, 'static-version'],
		[
			'disallowed markup in the static version',
			{ fallbackHtml: '<h1>Winter</h1><form action="/x"><input></form>' },
			'static-version'
		]
	] as const)('%s is refused', async (_, draft, id) => {
		const fixture = await seed();
		await setDraft(fixture.t, fixture.templateId, draft);
		const checks = await fixture.t.action(internal.checks.forTemplate, {
			templateId: fixture.templateId
		});
		expect(checks.find((c) => c.id === id)?.level).toBe('blocking');
		expect(await errorData(publish(fixture))).toMatchObject({ code: 'CHECKS_FAILED' });
		expect(
			await errorData(fixture.designer.action(api.campaigns.sendTest, message(fixture.templateId)))
		).toMatchObject({ code: 'CHECKS_FAILED' });
		expect(await fixture.t.run((ctx) => ctx.db.query('publicationRevisions').collect())).toEqual(
			[]
		);
	});

	test('Tailwind classes used only in the static version are compiled', async () => {
		const fixture = await seed();
		await setDraft(fixture.t, fixture.templateId, {
			css: tailwindImport,
			fallbackHtml: '<p class="text-fuchsia-700">Sale ends 31 December.</p>'
		});
		const campaignId = await publish(fixture);
		const css = await fixture.t.run(async (ctx) => {
			const campaign = (await ctx.db.get(campaignId))!;
			const revision = (await ctx.db.get(campaign.revisionId))!;
			return (await ctx.db.get(revision.artifactId))!.css;
		});
		expect(css).toContain('.text-fuchsia-700');
	});

	test('is refused while interactive promotions are switched off', async () => {
		const fixture = await seed({ flag: false });
		expect(await errorData(publish(fixture))).toMatchObject({ code: 'NOT_AVAILABLE' });
		expect(
			await errorData(fixture.designer.action(api.campaigns.sendTest, message(fixture.templateId)))
		).toMatchObject({ code: 'NOT_AVAILABLE' });
		// Making the draft static again publishes it.
		await setFlag(fixture.t, true);
		await fixture.designer.mutation(api.templates.autosave, {
			templateId: fixture.templateId,
			expectedVersion: 2,
			html: '<h1>Winter</h1>',
			css: '',
			interactive: null
		});
		await setFlag(fixture.t, false);
		const campaignId = await fixture.designer.action(api.campaigns.publish, {
			...message(fixture.templateId),
			version: 3,
			idempotencyKey: 'static'
		});
		const revision = await fixture.t.run(async (ctx) => {
			const campaign = (await ctx.db.get(campaignId))!;
			return (await ctx.db.get(campaign.revisionId))!;
		});
		expect(revision.interactiveArtifactId).toBeUndefined();
	});
});
