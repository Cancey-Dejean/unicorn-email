import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import {
	action,
	internalMutation,
	internalQuery,
	mutation,
	query,
	type QueryCtx
} from './_generated/server';
import { requirePublisherMember } from './lib/auth';
import {
	allowedAssetTypes,
	assetPath,
	maxAssetBytes,
	maxAssetNameLength,
	maxPublisherAssetBytes,
	maxPublisherAssets,
	sniffImageType
} from './lib/assets';
import { spendRate } from './lib/rateLimits';

// Asset uploads (issue 46). Every function acts for one publisher and checks the caller's
// membership of it; an asset of another publisher is refused with `FORBIDDEN`. Uploading takes
// three steps, as Convex file storage does: an upload URL, the browser's POST of the file, then
// `register`, which checks the stored bytes before the file becomes an asset.

/** How long an upload may wait to be registered before its file is deleted. */
const orphanAfter = 24 * 60 * 60_000;
const orphanPageSize = 100;

/** The asset's stable URL, or its path where the deployment's URL isn't known (tests). */
function assetUrl(assetId: Id<'assets'>) {
	return `${process.env.CONVEX_SITE_URL ?? ''}${assetPath(assetId)}`;
}

const assetRow = v.object({
	_id: v.id('assets'),
	name: v.string(),
	contentType: v.string(),
	size: v.number(),
	url: v.string(),
	createdAt: v.number()
});

const listedAsset = v.object({
	...assetRow.fields,
	/** Templates and promotion drafts whose working copy uses it. */
	usedIn: v.number(),
	/** Whether a published promotion shows it, so it can't be deleted. */
	published: v.boolean(),
	/** Whether any promotion uses it, in its draft or a published version: see `promotions`. */
	inPromotion: v.boolean()
});

/**
 * Refuses with `QUOTA_EXCEEDED` when `adding` more bytes would take the publisher over its quota.
 * Asset rows are small, so reading them all to add them up is cheap, and `list` does the same.
 */
async function checkQuota(ctx: QueryCtx, publisherId: Id<'publishers'>, adding: number) {
	const assets = await ctx.db
		.query('assets')
		.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
		.collect();
	const bytes = assets.reduce((sum, asset) => sum + asset.size, adding);
	if (assets.length >= maxPublisherAssets || bytes > maxPublisherAssetBytes) {
		throw new ConvexError({ code: 'QUOTA_EXCEEDED', limit: maxPublisherAssetBytes });
	}
}

/**
 * A URL the browser can POST one file to. The file is only an asset once registered. Refused with
 * `QUOTA_EXCEEDED` when the publisher has no room left, and `RATE_LIMITED` after too many uploads.
 */
export const generateUploadUrl = mutation({
	args: { publisherId: v.id('publishers') },
	returns: v.string(),
	handler: async (ctx, { publisherId }) => {
		await requirePublisherMember(ctx, publisherId);
		await checkQuota(ctx, publisherId, 1);
		await spendRate(ctx, 'upload', publisherId);
		return await ctx.storage.generateUploadUrl();
	}
});

/**
 * Makes an uploaded file one of the publisher's assets, after checking its bytes: an allowed
 * image type, at most `maxAssetBytes`, and room in the publisher's quota. A file that fails is
 * deleted, with `TOO_LARGE`, `UNSUPPORTED_TYPE` or `QUOTA_EXCEEDED`.
 */
export const register = action({
	args: { publisherId: v.id('publishers'), storageId: v.id('_storage'), name: v.string() },
	returns: assetRow,
	handler: async (ctx, { publisherId, storageId, name }): Promise<typeof assetRow.type> => {
		await ctx.runQuery(internal.assets.checkMember, { publisherId });
		const file = await ctx.storage.get(storageId);
		if (file === null) throw new ConvexError({ code: 'NOT_FOUND' });

		if (file.size > maxAssetBytes) {
			await ctx.storage.delete(storageId);
			throw new ConvexError({ code: 'TOO_LARGE', limit: maxAssetBytes });
		}
		const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
		const contentType = sniffImageType(head);
		if (contentType === null) {
			await ctx.storage.delete(storageId);
			throw new ConvexError({ code: 'UNSUPPORTED_TYPE', allowed: allowedAssetTypes });
		}
		try {
			return await ctx.runMutation(internal.assets.insert, {
				publisherId,
				storageId,
				name,
				contentType,
				size: file.size
			});
		} catch (error) {
			if (error instanceof ConvexError && error.data.code === 'QUOTA_EXCEEDED') {
				await ctx.storage.delete(storageId);
			}
			throw error;
		}
	}
});

export const checkMember = internalQuery({
	args: { publisherId: v.id('publishers') },
	returns: v.null(),
	handler: async (ctx, { publisherId }) => {
		await requirePublisherMember(ctx, publisherId);
		return null;
	}
});

export const insert = internalMutation({
	args: {
		publisherId: v.id('publishers'),
		storageId: v.id('_storage'),
		name: v.string(),
		contentType: v.string(),
		size: v.number()
	},
	returns: assetRow,
	handler: async (ctx, { publisherId, storageId, name, contentType, size }) => {
		const { user } = await requirePublisherMember(ctx, publisherId);
		// One file is one asset, so a file can't be claimed by a second publisher.
		const existing = await ctx.db
			.query('assets')
			.withIndex('by_storage', (q) => q.eq('storageId', storageId))
			.first();
		if (existing !== null) throw new ConvexError({ code: 'ALREADY_REGISTERED' });
		await checkQuota(ctx, publisherId, size);
		const trimmed = name.trim().slice(0, maxAssetNameLength) || 'Untitled image';
		const assetId = await ctx.db.insert('assets', {
			publisherId,
			storageId,
			name: trimmed,
			contentType,
			size,
			createdBy: user._id
		});
		const asset = (await ctx.db.get(assetId))!;
		return row(asset);
	}
});

function row(asset: Doc<'assets'>) {
	return {
		_id: asset._id,
		name: asset.name,
		contentType: asset.contentType,
		size: asset.size,
		url: assetUrl(asset._id),
		createdAt: asset._creationTime
	};
}

/**
 * The publisher's assets, newest first, with where each is used: by the templates and drafts
 * whose working copy has its path, and whether a published promotion shows it.
 */
export const list = query({
	args: { publisherId: v.id('publishers') },
	returns: v.array(listedAsset),
	handler: async (ctx, { publisherId }) => {
		await requirePublisherMember(ctx, publisherId);
		const [assets, templates, artifacts] = await Promise.all([
			ctx.db
				.query('assets')
				.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
				.order('desc')
				.collect(),
			ctx.db
				.query('templates')
				.withIndex('by_publisher_promotion', (q) => q.eq('publisherId', publisherId))
				.collect(),
			ctx.db
				.query('renderArtifacts')
				.withIndex('by_publisher_hash', (q) => q.eq('publisherId', publisherId))
				.collect()
		]);
		return assets.map((asset) => {
			const path = assetPath(asset._id);
			const using = templates.filter((template) => uses(template, path));
			const published = artifacts.some((artifact) => uses(artifact, path));
			return {
				...row(asset),
				usedIn: using.length,
				published,
				inPromotion: published || using.some((template) => template.promotionId !== undefined)
			};
		});
	}
});

/**
 * The promotions that use an asset, newest first, and which part of each does: the version
 * followers have, else the draft, else only an earlier version or a test send. Gallery templates
 * aren't promotions, so they're left out. Empty once the asset is deleted.
 */
export const promotions = query({
	args: { assetId: v.id('assets') },
	returns: v.array(
		v.object({
			_id: v.id('promotions'),
			title: v.string(),
			/** The promotion's draft, which the editor opens. */
			draftId: v.optional(v.id('templates')),
			where: v.union(v.literal('current'), v.literal('draft'), v.literal('earlier'))
		})
	),
	handler: async (ctx, { assetId }) => {
		const asset = await ctx.db.get(assetId);
		if (asset === null) return [];
		const { publisherId } = asset;
		await requirePublisherMember(ctx, publisherId);
		const path = assetPath(assetId);
		const [promotions, templates, artifacts] = await Promise.all([
			ctx.db
				.query('promotions')
				.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
				.order('desc')
				.collect(),
			ctx.db
				.query('templates')
				.withIndex('by_publisher_promotion', (q) => q.eq('publisherId', publisherId))
				.collect(),
			ctx.db
				.query('renderArtifacts')
				.withIndex('by_publisher_hash', (q) => q.eq('publisherId', publisherId))
				.collect()
		]);
		const drafts = new Map(templates.map((template) => [template.promotionId, template]));
		const showing = new Set(artifacts.filter((a) => uses(a, path)).map((a) => a._id));
		const rows = await Promise.all(
			promotions.map(async (promotion) => {
				const draft = drafts.get(promotion._id);
				// Only a published use needs the revisions read.
				const revisions = showing.size
					? await ctx.db
							.query('publicationRevisions')
							.withIndex('by_promotion_number', (q) => q.eq('promotionId', promotion._id))
							.collect()
					: [];
				const shown = revisions.filter(
					(r) =>
						showing.has(r.artifactId) ||
						(r.interactiveArtifactId !== undefined && showing.has(r.interactiveArtifactId))
				);
				const where = shown.some((r) => r._id === promotion.currentRevisionId)
					? ('current' as const)
					: draft && uses(draft, path)
						? ('draft' as const)
						: shown.length
							? ('earlier' as const)
							: undefined;
				return where && { _id: promotion._id, title: promotion.title, draftId: draft?._id, where };
			})
		);
		return rows.filter((r) => r !== undefined);
	}
});

/**
 * Whether a template or artifact shows the asset at `path`: in its HTML or CSS, its components'
 * props, or a draft's static version (issue 77).
 */
function uses(doc: Doc<'templates'> | Doc<'renderArtifacts'>, path: string) {
	if (doc.html.includes(path) || doc.css.includes(path)) return true;
	const manifest = 'interactive' in doc ? doc.interactive?.manifest : undefined;
	const placed = manifest ?? ('manifest' in doc ? doc.manifest : undefined);
	if (placed && JSON.stringify(placed).includes(path)) return true;
	return 'interactive' in doc && doc.interactive?.fallbackHtml.includes(path) === true;
}

/** Whether a published promotion of the publisher shows this asset. */
async function inPublishedUse(ctx: QueryCtx, publisherId: Id<'publishers'>, assetId: Id<'assets'>) {
	const path = assetPath(assetId);
	const artifacts = await ctx.db
		.query('renderArtifacts')
		.withIndex('by_publisher_hash', (q) => q.eq('publisherId', publisherId))
		.collect();
	return artifacts.some((artifact) => uses(artifact, path));
}

/**
 * Deletes an asset and its file. Refused with `IN_USE` while a published promotion shows it:
 * published promotions never change, so their images have to stay. A draft that uses it shows
 * it as missing, which the prepublish checks report (issue 47).
 */
export const remove = mutation({
	args: { assetId: v.id('assets') },
	returns: v.null(),
	handler: async (ctx, { assetId }) => {
		const asset = await ctx.db.get(assetId);
		if (asset === null) throw new ConvexError({ code: 'NOT_FOUND' });
		await requirePublisherMember(ctx, asset.publisherId);
		if (await inPublishedUse(ctx, asset.publisherId, assetId)) {
			throw new ConvexError({ code: 'IN_USE' });
		}
		await ctx.storage.delete(asset.storageId);
		await ctx.db.delete(assetId);
		return null;
	}
});

/**
 * Deletes files uploaded at least a day ago that never became assets, since only assets count
 * towards a publisher's quota. Assets are the only thing kept in file storage. Oldest first, in
 * pages, each page its own transaction.
 */
export const removeOrphanFiles = internalMutation({
	args: { cursor: v.optional(v.string()) },
	returns: v.null(),
	handler: async (ctx, { cursor }) => {
		const page = await ctx.db.system
			.query('_storage')
			.paginate({ numItems: orphanPageSize, cursor: cursor ?? null });
		const uploadedBefore = Date.now() - orphanAfter;
		const old = page.page.filter((file) => file._creationTime < uploadedBefore);
		for (const file of old) {
			const asset = await ctx.db
				.query('assets')
				.withIndex('by_storage', (q) => q.eq('storageId', file._id))
				.first();
			if (asset === null) await ctx.storage.delete(file._id);
		}
		if (!page.isDone && old.length === page.page.length) {
			await ctx.scheduler.runAfter(0, internal.assets.removeOrphanFiles, {
				cursor: page.continueCursor
			});
		}
		return null;
	}
});

/** What the asset route serves for an ID from a URL, or `null` for nothing. */
export const servable = internalQuery({
	args: { assetId: v.string() },
	returns: v.union(v.object({ storageId: v.id('_storage'), contentType: v.string() }), v.null()),
	handler: async (ctx, args) => {
		const assetId = ctx.db.normalizeId('assets', args.assetId);
		const asset = assetId === null ? null : await ctx.db.get(assetId);
		return asset && { storageId: asset.storageId, contentType: asset.contentType };
	}
});
