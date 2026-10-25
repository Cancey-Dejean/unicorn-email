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
	sniffImageType
} from './lib/assets';

// Asset uploads (issue 46). Every function acts for one publisher and checks the caller's
// membership of it; an asset of another publisher is refused with `FORBIDDEN`. Uploading takes
// three steps, as Convex file storage does: an upload URL, the browser's POST of the file, then
// `register`, which checks the stored bytes before the file becomes an asset.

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
	published: v.boolean()
});

/** A URL the browser can POST one file to. The file is only an asset once registered. */
export const generateUploadUrl = mutation({
	args: { publisherId: v.id('publishers') },
	returns: v.string(),
	handler: async (ctx, { publisherId }) => {
		await requirePublisherMember(ctx, publisherId);
		return await ctx.storage.generateUploadUrl();
	}
});

/**
 * Makes an uploaded file one of the publisher's assets, after checking its bytes: an allowed
 * image type and at most `maxAssetBytes`. A file that fails is deleted, with `TOO_LARGE` or
 * `UNSUPPORTED_TYPE`.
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
		return await ctx.runMutation(internal.assets.insert, {
			publisherId,
			storageId,
			name,
			contentType,
			size: file.size
		});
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
		const uses = (path: string) => (doc: { html: string; css: string }) =>
			doc.html.includes(path) || doc.css.includes(path);
		return assets.map((asset) => {
			const path = assetPath(asset._id);
			return {
				...row(asset),
				usedIn: templates.filter(uses(path)).length,
				published: artifacts.some(uses(path))
			};
		});
	}
});

/** Whether a published promotion of the publisher shows this asset. */
async function inPublishedUse(ctx: QueryCtx, publisherId: Id<'publishers'>, assetId: Id<'assets'>) {
	const path = assetPath(assetId);
	const artifacts = await ctx.db
		.query('renderArtifacts')
		.withIndex('by_publisher_hash', (q) => q.eq('publisherId', publisherId))
		.collect();
	return artifacts.some((artifact) => artifact.html.includes(path) || artifact.css.includes(path));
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
