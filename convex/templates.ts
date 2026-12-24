import { paginationOptsValidator, paginationResultValidator } from 'convex/server';
import { ConvexError, v, type Infer } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import {
	internalQuery,
	mutation,
	query,
	type MutationCtx,
	type QueryCtx
} from './_generated/server';
import { isEnabled } from './featureFlags';
import { requirePublisherMember } from './lib/auth';
import { previewLinkExpiry } from './lib/contentLinks';
import { prepareInteractive } from './lib/interactive/prepare';
import { signedPreviewLink } from './lib/interactiveLinks';
import { sha256 } from './lib/sha256';
import { registry } from '../lib/interactive/registry';
import { maxManifestComponents } from './lib/interactive/manifest';
import { starterById } from './lib/starters';
import { spendRate } from './lib/rateLimits';
import { takeBack } from './lib/seriesIssues';
import {
	maxDraftManifestLength,
	maxNameLength,
	maxNoteLength,
	maxPastPromotions,
	maxSourceLength
} from './lib/templateLimits';
import { interactiveDraft } from './schema';

// Templates and their revision history (issue 41). Every function acts for one publisher and
// checks the caller's membership of it (PLAN.md, "Authorization rules" 3): a template of
// another publisher is refused with `FORBIDDEN`, whatever ID the client sends. The HTML and CSS
// stored here are untrusted designer input; only the sanitized artifact made at publish is ever
// shown to subscribers.

type Ctx = QueryCtx | MutationCtx;
type InteractiveDraft = Infer<typeof interactiveDraft>;

/**
 * A draft's working copy as a write sets it. `interactive` left out keeps the draft's own, so an
 * editor that doesn't show components never drops them; `null` makes the draft static again.
 */
type Source = { html: string; css: string; interactive?: InteractiveDraft | null };

/** Whether two drafts' interactive parts are the same, both absent included. */
function sameInteractive(a: InteractiveDraft | undefined, b: InteractiveDraft | undefined) {
	return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

/** The template, if it exists. Throws `NOT_FOUND` otherwise; callers then check membership. */
async function getTemplate(ctx: Ctx, templateId: Id<'templates'>): Promise<Doc<'templates'>> {
	const template = await ctx.db.get(templateId);
	if (template === null) throw new ConvexError({ code: 'NOT_FOUND' });
	return template;
}

function checkSource({ html, css, interactive }: Source) {
	if (html.length > maxSourceLength || css.length > maxSourceLength) {
		throw new ConvexError({ code: 'TOO_LARGE', limit: maxSourceLength });
	}
	if (!interactive) return;
	if (interactive.fallbackHtml.length > maxSourceLength) {
		throw new ConvexError({ code: 'TOO_LARGE', limit: maxSourceLength });
	}
	if (interactive.manifest.length > maxManifestComponents) {
		throw new ConvexError({ code: 'TOO_MANY_COMPONENTS', limit: maxManifestComponents });
	}
	if (JSON.stringify(interactive.manifest).length > maxDraftManifestLength) {
		throw new ConvexError({ code: 'TOO_LARGE', limit: maxDraftManifestLength });
	}
}

/**
 * Refuses to make a draft interactive while the `interactivePromotions` flag is off, so the
 * feature stays dark on the server as well as in the studio (issue 77). Leaving a draft's
 * components as they are, or removing them, is always allowed.
 */
async function checkInteractiveAllowed(ctx: Ctx, interactive: Source['interactive']) {
	if (interactive && !(await isEnabled(ctx, 'interactivePromotions'))) {
		throw new ConvexError({ code: 'NOT_AVAILABLE' });
	}
}

function checkText(text: string, max: number) {
	const trimmed = text.trim();
	if (!trimmed || trimmed.length > max) throw new ConvexError({ code: 'INVALID', max });
	return trimmed;
}

async function nameOf(ctx: Ctx, userId: Id<'users'>) {
	return (await ctx.db.get(userId))?.name;
}

/** Records the template's working copy as its next revision. */
async function snapshot(
	ctx: MutationCtx,
	template: Doc<'templates'>,
	note: string,
	createdBy: Id<'users'>
): Promise<Id<'templateRevisions'>> {
	const latest = await ctx.db
		.query('templateRevisions')
		.withIndex('by_template_number', (q) => q.eq('templateId', template._id))
		.order('desc')
		.first();
	return await ctx.db.insert('templateRevisions', {
		templateId: template._id,
		publisherId: template.publisherId,
		number: (latest?.number ?? 0) + 1,
		version: template.version,
		html: template.html,
		css: template.css,
		interactive: template.interactive,
		note,
		createdBy
	});
}

/** Inserts a template with its first revision. Shared with the seed. */
export async function insertTemplate(
	ctx: MutationCtx,
	fields: Pick<Doc<'templates'>, 'publisherId' | 'name' | 'html' | 'css'> &
		Partial<Pick<Doc<'templates'>, 'promotionId' | 'startedFrom' | 'interactive'>>,
	note: string,
	userId: Id<'users'>
): Promise<Id<'templates'>> {
	const templateId = await ctx.db.insert('templates', {
		...fields,
		version: 1,
		createdBy: userId,
		updatedBy: userId,
		updatedAt: Date.now()
	});
	await snapshot(ctx, (await ctx.db.get(templateId))!, note, userId);
	return templateId;
}

const saveResult = v.union(
	v.object({ status: v.literal('saved'), version: v.number() }),
	v.object({
		status: v.literal('conflict'),
		/** The newer working copy someone else saved, for Compare / Load theirs / Keep mine. */
		theirs: v.object({
			version: v.number(),
			html: v.string(),
			css: v.string(),
			interactive: v.optional(interactiveDraft),
			updatedAt: v.number(),
			updatedByName: v.optional(v.string())
		})
	})
);
type SaveResult = Infer<typeof saveResult>;

/**
 * Writes the working copy if nobody has written since `expectedVersion`; otherwise writes
 * nothing and returns theirs. To keep your own copy after a conflict, save again with their
 * version as `expectedVersion`. Only a write counts towards `limit`, the caller's rate limit.
 */
async function writeIfCurrent(
	ctx: MutationCtx,
	limit: 'autosave' | 'saveVersion',
	template: Doc<'templates'>,
	userId: Id<'users'>,
	expectedVersion: number,
	source: Source
): Promise<{ result: SaveResult; written: Doc<'templates'> | null }> {
	if (template.version !== expectedVersion) {
		const theirs = {
			version: template.version,
			html: template.html,
			css: template.css,
			interactive: template.interactive,
			updatedAt: template.updatedAt,
			updatedByName: await nameOf(ctx, template.updatedBy)
		};
		return { result: { status: 'conflict', theirs }, written: null };
	}
	checkSource(source);
	await spendRate(ctx, limit, userId);
	const { html, css } = source;
	const interactive =
		source.interactive === undefined ? template.interactive : (source.interactive ?? undefined);
	const change = {
		html,
		css,
		interactive,
		version: template.version + 1,
		updatedBy: userId,
		updatedAt: Date.now()
	};
	await ctx.db.patch(template._id, change);
	// A series' next issue was approved as it read then (issue 79): changed, it needs a new yes.
	const changed =
		html !== template.html ||
		css !== template.css ||
		!sameInteractive(interactive, template.interactive);
	if (changed && template.promotionId) await takeBack(ctx, template.promotionId);
	return {
		result: { status: 'saved', version: change.version },
		written: { ...template, ...change }
	};
}

/** The publisher's template gallery, by name, with how many promotions started from each. */
export const gallery = query({
	args: { publisherId: v.id('publishers') },
	returns: v.array(
		v.object({
			_id: v.id('templates'),
			name: v.string(),
			html: v.string(),
			css: v.string(),
			updatedAt: v.number(),
			usedIn: v.number()
		})
	),
	handler: async (ctx, { publisherId }) => {
		await requirePublisherMember(ctx, publisherId);
		const templates = await ctx.db
			.query('templates')
			.withIndex('by_publisher_promotion', (q) =>
				q.eq('publisherId', publisherId).eq('promotionId', undefined)
			)
			.collect();
		const rows = await Promise.all(
			templates.map(async (t) => ({
				_id: t._id,
				name: t.name,
				html: t.html,
				css: t.css,
				updatedAt: t.updatedAt,
				usedIn: (
					await ctx.db
						.query('templates')
						.withIndex('by_started_from', (q) => q.eq('startedFrom', t._id))
						.collect()
				).length
			}))
		);
		return rows.sort((a, b) => a.name.localeCompare(b.name));
	}
});

/**
 * A template's working copy and its concurrency token, for the editor. Takes the URL's ID as a
 * string, so a malformed one is `NOT_FOUND` like a missing one.
 */
export const get = query({
	args: { templateId: v.string() },
	returns: v.object({
		_id: v.id('templates'),
		publisherId: v.id('publishers'),
		name: v.string(),
		promotionId: v.optional(v.id('promotions')),
		html: v.string(),
		css: v.string(),
		interactive: v.optional(interactiveDraft),
		/**
		 * Whether the studio offers interactive promotions: the `interactivePromotions` flag
		 * (issue 77). Read with the template, so an editor ahead of its deployment sees it off.
		 */
		interactiveAvailable: v.boolean(),
		version: v.number(),
		updatedAt: v.number(),
		updatedByName: v.optional(v.string())
	}),
	handler: async (ctx, args) => {
		const templateId = ctx.db.normalizeId('templates', args.templateId);
		if (templateId === null) throw new ConvexError({ code: 'NOT_FOUND' });
		const template = await getTemplate(ctx, templateId);
		await requirePublisherMember(ctx, template.publisherId);
		return {
			_id: template._id,
			publisherId: template.publisherId,
			name: template.name,
			promotionId: template.promotionId,
			html: template.html,
			css: template.css,
			interactive: template.interactive,
			interactiveAvailable: await isEnabled(ctx, 'interactivePromotions'),
			version: template.version,
			updatedAt: template.updatedAt,
			updatedByName: await nameOf(ctx, template.updatedBy)
		};
	}
});

/**
 * A template's revisions, newest first, a page at a time for the History panel. Each revision
 * holds a full copy of the source, so reading them all at once fails once there are many.
 */
export const history = query({
	args: { templateId: v.id('templates'), paginationOpts: paginationOptsValidator },
	returns: paginationResultValidator(
		v.object({
			_id: v.id('templateRevisions'),
			number: v.number(),
			note: v.string(),
			createdAt: v.number(),
			authorName: v.optional(v.string())
		})
	),
	handler: async (ctx, { templateId, paginationOpts }) => {
		const template = await getTemplate(ctx, templateId);
		await requirePublisherMember(ctx, template.publisherId);
		const result = await ctx.db
			.query('templateRevisions')
			.withIndex('by_template_number', (q) => q.eq('templateId', templateId))
			.order('desc')
			.paginate(paginationOpts);
		return {
			...result,
			page: await Promise.all(
				result.page.map(async (r) => ({
					_id: r._id,
					number: r.number,
					note: r.note,
					createdAt: r._creationTime,
					authorName: await nameOf(ctx, r.createdBy)
				}))
			)
		};
	}
});

/** One revision's HTML and CSS, and its interactive parts if it had any, for History's Preview. */
export const revision = query({
	args: { revisionId: v.id('templateRevisions') },
	returns: v.object({
		number: v.number(),
		html: v.string(),
		css: v.string(),
		interactive: v.optional(interactiveDraft)
	}),
	handler: async (ctx, { revisionId }) => {
		const revision = await ctx.db.get(revisionId);
		if (revision === null) throw new ConvexError({ code: 'NOT_FOUND' });
		await requirePublisherMember(ctx, revision.publisherId);
		return {
			number: revision.number,
			html: revision.html,
			css: revision.css,
			interactive: revision.interactive
		};
	}
});

/** A new, empty template in the publisher's gallery. */
export const create = mutation({
	args: { publisherId: v.id('publishers'), name: v.string() },
	returns: v.id('templates'),
	handler: async (ctx, { publisherId, name }) => {
		const { user } = await requirePublisherMember(ctx, publisherId);
		const trimmed = checkText(name, maxNameLength);
		await spendRate(ctx, 'createTemplate', user._id);
		return await insertTemplate(
			ctx,
			{ publisherId, name: trimmed, html: '', css: '' },
			'Created',
			user._id
		);
	}
});

/**
 * Renames a template, and the promotion when it is that promotion's draft. The name is not part
 * of the working copy, so it leaves `version` alone and never conflicts with a save.
 */
export const rename = mutation({
	args: { templateId: v.id('templates'), name: v.string() },
	returns: v.null(),
	handler: async (ctx, args) => {
		const template = await getTemplate(ctx, args.templateId);
		await requirePublisherMember(ctx, template.publisherId);
		const name = checkText(args.name, maxNameLength);
		await ctx.db.patch(template._id, { name });
		if (template.promotionId !== undefined) {
			await ctx.db.patch(template.promotionId, { title: name });
		}
		return null;
	}
});

/** A copy of a template's working copy as a new gallery template. */
export const duplicate = mutation({
	args: { templateId: v.id('templates') },
	returns: v.id('templates'),
	handler: async (ctx, { templateId }) => {
		const template = await getTemplate(ctx, templateId);
		const { user } = await requirePublisherMember(ctx, template.publisherId);
		await spendRate(ctx, 'createTemplate', user._id);
		return await insertTemplate(
			ctx,
			{
				publisherId: template.publisherId,
				name: `Copy of ${template.name}`.slice(0, maxNameLength),
				html: template.html,
				css: template.css,
				interactive: template.interactive
			},
			`Duplicated from “${template.name}”`,
			user._id
		);
	}
});

type NewDraft = {
	publisherId: Id<'publishers'>;
	title: string;
	source: { html: string; css: string; interactive?: InteractiveDraft };
	note: string;
	startedFrom?: Id<'templates'>;
	userId: Id<'users'>;
};

/** `insertDraft` for someone asking for one, which their limit counts. */
async function startDraft(ctx: MutationCtx, draft: NewDraft) {
	const title = checkText(draft.title, maxNameLength);
	await spendRate(ctx, 'createTemplate', draft.userId);
	return await insertDraft(ctx, { ...draft, title });
}

/**
 * A new promotion for `publisherId` with its own draft, holding `source`. Shared with series,
 * which make theirs on their own dates (issue 79).
 */
export async function insertDraft(
	ctx: MutationCtx,
	{ publisherId, title, source, note, startedFrom, userId }: NewDraft
) {
	const promotionId = await ctx.db.insert('promotions', {
		publisherId,
		title,
		createdBy: userId,
		status: 'active'
	});
	const draftId = await insertTemplate(
		ctx,
		{
			publisherId,
			name: title,
			html: source.html,
			css: source.css,
			interactive: source.interactive,
			promotionId,
			startedFrom
		},
		note,
		userId
	);
	return { promotionId, templateId: draftId };
}

const started = v.object({ promotionId: v.id('promotions'), templateId: v.id('templates') });

/**
 * Starts a promotion from a gallery template: a new promotion with its own draft, copied from
 * the template's working copy. Later edits to either never reach the other.
 */
export const startPromotion = mutation({
	args: { templateId: v.id('templates'), title: v.string() },
	returns: started,
	handler: async (ctx, { templateId, title }) => {
		const template = await getTemplate(ctx, templateId);
		const { user } = await requirePublisherMember(ctx, template.publisherId);
		if (template.promotionId !== undefined) throw new ConvexError({ code: 'NOT_A_TEMPLATE' });
		return await startDraft(ctx, {
			publisherId: template.publisherId,
			title,
			source: template,
			note: `Started from “${template.name}”`,
			startedFrom: template._id,
			userId: user._id
		});
	}
});

/**
 * Starts a promotion from anything the New promotion page offers (issue 70, design 22): nothing,
 * one of Unicorn Email's starters, one of the publisher's templates, or one of their promotions.
 * Each is copied, so later edits to either side never reach the other.
 */
export const start = mutation({
	args: {
		publisherId: v.id('publishers'),
		title: v.string(),
		from: v.union(
			v.object({ kind: v.literal('blank') }),
			v.object({ kind: v.literal('starter'), starterId: v.string() }),
			v.object({ kind: v.literal('template'), templateId: v.id('templates') }),
			v.object({ kind: v.literal('promotion'), promotionId: v.id('promotions') })
		)
	},
	returns: started,
	handler: async (ctx, { publisherId, title, from }) => {
		const { user } = await requirePublisherMember(ctx, publisherId);
		const begin = (
			source: { html: string; css: string; interactive?: InteractiveDraft },
			note: string,
			startedFrom?: Id<'templates'>
		) => startDraft(ctx, { publisherId, title, source, note, startedFrom, userId: user._id });
		if (from.kind === 'blank') return await begin({ html: '', css: '' }, 'Started blank');
		if (from.kind === 'starter') {
			const starter = starterById(from.starterId);
			if (!starter) throw new ConvexError({ code: 'NOT_FOUND' });
			return await begin(starter, `Started from the “${starter.name}” starter`);
		}
		if (from.kind === 'template') {
			const template = await ctx.db.get(from.templateId);
			// Another publisher's template, or a promotion's draft, is not one to start from.
			if (!template || template.publisherId !== publisherId || template.promotionId !== undefined) {
				throw new ConvexError({ code: 'NOT_FOUND' });
			}
			return await begin(template, `Started from “${template.name}”`, template._id);
		}
		const promotion = await ctx.db.get(from.promotionId);
		const draft =
			promotion?.publisherId === publisherId
				? await ctx.db
						.query('templates')
						.withIndex('by_publisher_promotion', (q) =>
							q.eq('publisherId', publisherId).eq('promotionId', promotion._id)
						)
						.first()
				: null;
		if (!promotion || !draft) throw new ConvexError({ code: 'NOT_FOUND' });
		return await begin(draft, `Started from the promotion “${promotion.title}”`);
	}
});

/**
 * The publisher's most recent promotions that have been published, newest first, with their
 * drafts' HTML and CSS for previews, to start a new promotion from (issue 70). Only the newest
 * `maxPastPromotions` are read in full: each carries its whole design for its preview.
 */
export const pastPromotions = query({
	args: { publisherId: v.id('publishers') },
	returns: v.array(
		v.object({
			_id: v.id('promotions'),
			title: v.string(),
			publishedAt: v.number(),
			html: v.string(),
			css: v.string()
		})
	),
	handler: async (ctx, { publisherId }) => {
		await requirePublisherMember(ctx, publisherId);
		const promotions = (
			await ctx.db
				.query('promotions')
				.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
				.collect()
		)
			.filter((p) => p.currentRevisionId !== undefined && p.status !== 'removed')
			// Newest first by when they were made, which is the order they went out in nearly always.
			.sort((a, b) => b._creationTime - a._creationTime)
			.slice(0, maxPastPromotions);
		const rows = await Promise.all(
			promotions.map(async (p) => {
				const [revision, draft] = await Promise.all([
					ctx.db.get(p.currentRevisionId!),
					ctx.db
						.query('templates')
						.withIndex('by_publisher_promotion', (q) =>
							q.eq('publisherId', publisherId).eq('promotionId', p._id)
						)
						.first()
				]);
				return (
					draft && {
						_id: p._id,
						title: p.title,
						publishedAt: revision?._creationTime ?? p._creationTime,
						html: draft.html,
						css: draft.css
					}
				);
			})
		);
		return rows.filter((r) => r !== null).sort((a, b) => b.publishedAt - a.publishedAt);
	}
});

/**
 * A write's `interactive`: the draft's components and static version, `null` to make it static,
 * or left out to keep what the draft has.
 */
const interactiveArg = v.optional(v.union(interactiveDraft, v.null()));

/** Autosave: writes the working copy without adding to the history. */
export const autosave = mutation({
	args: {
		templateId: v.id('templates'),
		expectedVersion: v.number(),
		html: v.string(),
		css: v.string(),
		interactive: interactiveArg
	},
	returns: saveResult,
	handler: async (ctx, { templateId, expectedVersion, html, css, interactive }) => {
		const template = await getTemplate(ctx, templateId);
		const { user } = await requirePublisherMember(ctx, template.publisherId);
		await checkInteractiveAllowed(ctx, interactive);
		const { result } = await writeIfCurrent(ctx, 'autosave', template, user._id, expectedVersion, {
			html,
			css,
			interactive
		});
		return result;
	}
});

/** Save: writes the working copy and records it in the history with a note. */
export const save = mutation({
	args: {
		templateId: v.id('templates'),
		expectedVersion: v.number(),
		html: v.string(),
		css: v.string(),
		interactive: interactiveArg,
		note: v.string()
	},
	returns: saveResult,
	handler: async (ctx, { templateId, expectedVersion, html, css, interactive, note }) => {
		const template = await getTemplate(ctx, templateId);
		const { user } = await requirePublisherMember(ctx, template.publisherId);
		const text = checkText(note, maxNoteLength);
		await checkInteractiveAllowed(ctx, interactive);
		const { result, written } = await writeIfCurrent(
			ctx,
			'saveVersion',
			template,
			user._id,
			expectedVersion,
			{ html, css, interactive }
		);
		if (written) await snapshot(ctx, written, text, user._id);
		return result;
	}
});

/**
 * Restore: makes an old revision the working copy, recorded as a new revision, so nothing is
 * lost. Refused like a save if someone wrote since `expectedVersion`. The revision's
 * interactive parts come back with it, and a static revision makes the draft static.
 */
export const restore = mutation({
	args: {
		templateId: v.id('templates'),
		revisionId: v.id('templateRevisions'),
		expectedVersion: v.number()
	},
	returns: saveResult,
	handler: async (ctx, { templateId, revisionId, expectedVersion }) => {
		const template = await getTemplate(ctx, templateId);
		const { user } = await requirePublisherMember(ctx, template.publisherId);
		const old = await ctx.db.get(revisionId);
		if (old === null || old.templateId !== templateId) {
			throw new ConvexError({ code: 'NOT_FOUND' });
		}
		// Restoring a copy of what is already there changes nothing, so it adds no revision.
		if (
			template.version === expectedVersion &&
			old.html === template.html &&
			old.css === template.css &&
			sameInteractive(old.interactive, template.interactive)
		) {
			return { status: 'saved' as const, version: template.version };
		}
		const { result, written } = await writeIfCurrent(
			ctx,
			'saveVersion',
			template,
			user._id,
			expectedVersion,
			{ html: old.html, css: old.css, interactive: old.interactive ?? null }
		);
		if (written) await snapshot(ctx, written, `Restored revision ${old.number}`, user._id);
		return result;
	}
});

/**
 * Prepares the draft's interactive preview (ADR-004, issue 77): runs `prepareInteractive` on the
 * HTML, the CSS and the components, exactly what publishing would store, and overwrites the
 * template's one `interactivePreviews` row with the result. The studio sends the CSS Tailwind
 * compiled in the browser; it is sanitized here like everything else. Nothing is written when the
 * result hasn't changed. Refused with `NOT_AVAILABLE` while the flag is off. A draft that doesn't
 * pass gets its problems back and leaves the row as it was, and the link query then names an
 * older version, which the studio doesn't load.
 */
export const preparePreview = mutation({
	args: {
		templateId: v.id('templates'),
		html: v.string(),
		css: v.string(),
		manifest: interactiveDraft.fields.manifest
	},
	returns: v.union(
		v.object({ ok: v.literal(true), version: v.string() }),
		v.object({ ok: v.literal(false), problems: v.array(v.string()) })
	),
	handler: async (ctx, { templateId, html, css, manifest }) => {
		const template = await getTemplate(ctx, templateId);
		const { user } = await requirePublisherMember(ctx, template.publisherId);
		if (!(await isEnabled(ctx, 'interactivePromotions'))) {
			throw new ConvexError({ code: 'NOT_AVAILABLE' });
		}
		checkSource({ html, css, interactive: { manifest, fallbackHtml: '' } });
		const prepared = prepareInteractive({ html, css, manifest }, registry);
		if (!prepared.ok) {
			return {
				ok: false as const,
				problems: prepared.code === 'TOO_LARGE' ? [prepared.message] : prepared.problems
			};
		}
		const version = await sha256(
			JSON.stringify(['preview', prepared.html, prepared.css, prepared.manifest])
		);
		const existing = await ctx.db
			.query('interactivePreviews')
			.withIndex('by_template', (q) => q.eq('templateId', templateId))
			.unique();
		if (existing?.version === version) return { ok: true as const, version };
		await spendRate(ctx, 'preview', user._id);
		const row = {
			templateId,
			publisherId: template.publisherId,
			html: prepared.html,
			css: prepared.css,
			manifest: prepared.manifest,
			version,
			updatedAt: Date.now()
		};
		if (existing) await ctx.db.replace(existing._id, row);
		else await ctx.db.insert('interactivePreviews', row);
		return { ok: true as const, version };
	}
});

/**
 * A short-lived link to the draft's interactive preview on the frames server (ADR-004, issue 77),
 * for members only, or why there is none. Live, so a new preview, the flag or a withdrawal reaches
 * the studio at once. `window` is the member's `previewWindowNow()`.
 */
export const interactivePreviewLink = query({
	args: { templateId: v.id('templates'), window: v.number() },
	returns: v.union(
		v.object({ url: v.string(), expires: v.number(), version: v.string() }),
		v.object({
			reason: v.union(
				v.literal('off'),
				v.literal('not-set-up'),
				v.literal('none'),
				v.literal('clock')
			)
		}),
		v.object({ reason: v.literal('withdrawn'), component: v.string() })
	),
	handler: async (ctx, { templateId, window }) => {
		const template = await getTemplate(ctx, templateId);
		await requirePublisherMember(ctx, template.publisherId);
		const expires = previewLinkExpiry(window, Date.now());
		if (expires === null) return { reason: 'clock' as const };
		return await signedPreviewLink(ctx, { templateId, expires });
	}
});

/**
 * The preview the `/interactive/preview/` route serves, when `version` is still the template's
 * latest (issue 77). The route has checked the link's signature; this takes the template ID as
 * text from the URL.
 */
export const servablePreview = internalQuery({
	args: { templateId: v.string(), version: v.string() },
	returns: v.union(
		v.null(),
		v.object({
			html: v.string(),
			css: v.string(),
			manifest: interactiveDraft.fields.manifest
		})
	),
	handler: async (ctx, args) => {
		const templateId = ctx.db.normalizeId('templates', args.templateId);
		if (templateId === null) return null;
		const preview = await ctx.db
			.query('interactivePreviews')
			.withIndex('by_template', (q) => q.eq('templateId', templateId))
			.unique();
		if (preview === null || preview.version !== args.version) return null;
		return { html: preview.html, css: preview.css, manifest: preview.manifest };
	}
});
