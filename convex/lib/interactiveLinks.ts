import type { Doc, Id } from '../_generated/dataModel';
import type { QueryCtx } from '../_generated/server';
import { isEnabled } from '../featureFlags';
import { registry } from '../../lib/interactive/registry';
import { signContentLink } from './contentLinks';

// Signed links to the third origin, for interactive promotions (ADR-004, issue 76). Issued by the
// same queries that issue content-origin links, after the same access checks, signed for the
// `interactive` purpose so neither kind of link works on the other origin.
//
// The kill switch has three levels, and each one is checked again when the frame loads, because
// the `/interactive/` route serves nothing that couldn't be linked to now:
//   - the `interactivePromotions` flag, for everyone at once;
//   - a component version marked `withdrawn` in the registry, for every promotion that uses it;
//   - a promotion taken down, as for any promotion.
// In each case the reader gets the static fallback the publisher published with it.

/**
 * The path the frames server serves a promotion's document at (`lib/interactive/frames/handler.ts`,
 * which a test holds to the same value; it isn't imported, so Convex bundles none of the frames
 * server).
 */
export const framePathPrefix = '/p/';

type Manifest = NonNullable<Doc<'renderArtifacts'>['manifest']>;

/**
 * Whether every component a manifest names is in the registry at that version and not withdrawn.
 * A manifest was checked when it was stored; this catches a version withdrawn since, and one a
 * later build removed.
 */
export function manifestIsLive(manifest: Manifest) {
	return manifest.every((component) =>
		registry.some(
			(entry) =>
				entry.name === component.name && entry.version === component.version && !entry.withdrawn
		)
	);
}

/**
 * The third origin, e.g. `https://unicorn-email-frames.vercel.app`, or null when unset or odd.
 * Plain `http:` only for `http://localhost:<port>`, where `scripts/dev-frames.ts` serves it in
 * development.
 */
export function framesOrigin(value = process.env.FRAMES_ORIGIN) {
	if (!value) return null;
	try {
		const url = new URL(value);
		const local = url.protocol === 'http:' && url.hostname === 'localhost' && url.port !== '';
		return (url.protocol === 'https:' || local) && url.origin === value.replace(/\/$/, '')
			? url.origin
			: null;
	} catch {
		return null;
	}
}

/**
 * A signed link to a revision's interactive artifact on the frames server, or null, and the reader
 * sees the static artifact: when the `interactivePromotions` flag is off, the deployment has no
 * `CONTENT_SIGNING_SECRET` or `FRAMES_ORIGIN`, the revision has no interactive artifact, or any of
 * its components isn't live (`manifestIsLive`).
 */
export async function signedInteractiveLink(
	ctx: QueryCtx,
	{
		promotionId,
		revision,
		expires
	}: { promotionId: string; revision: Doc<'publicationRevisions'>; expires: number }
) {
	const secret = process.env.CONTENT_SIGNING_SECRET;
	const origin = framesOrigin();
	if (!secret || !origin || revision.interactiveArtifactId === undefined) return null;
	if (!(await isEnabled(ctx, 'interactivePromotions'))) return null;
	const artifact = await ctx.db.get(revision.interactiveArtifactId);
	if (artifact?.manifest === undefined || !manifestIsLive(artifact.manifest)) return null;
	const claims = { promotionId, artifactId: artifact._id, expires };
	const query = new URLSearchParams({
		p: promotionId,
		e: String(expires),
		s: await signContentLink(secret, claims, 'interactive')
	});
	return { url: `${origin}${framePathPrefix}${artifact._id}?${query}`, expires };
}

/** The path the frames server serves a studio preview at (issue 77), held to the handler's by a test. */
export const previewFramePathPrefix = '/preview/';

/**
 * A preview link's claims, in the shape every signed link has: the template stands where a
 * promotion would, and the preview's version where an artifact would. Signed for the
 * `interactive-preview` purpose, so it reads as
 * `interactive-preview-link:v1|<template ID>|<version>|<expires>` and no other route accepts it.
 */
export function previewClaims({
	templateId,
	version,
	expires
}: {
	templateId: string;
	version: string;
	expires: number;
}) {
	return { promotionId: templateId, artifactId: version, expires };
}

/** Why the studio can't show a draft's interactive preview, for the line under the canvas. */
export type PreviewUnavailable =
	| { reason: 'off' }
	| { reason: 'not-set-up' }
	| { reason: 'none' }
	| { reason: 'withdrawn'; component: string };

/**
 * A signed link to a template's interactive preview on the frames server (ADR-004, issue 77), or
 * why there is none. The caller checks membership first.
 */
export async function signedPreviewLink(
	ctx: QueryCtx,
	{ templateId, expires }: { templateId: Id<'templates'>; expires: number }
): Promise<{ url: string; expires: number; version: string } | PreviewUnavailable> {
	if (!(await isEnabled(ctx, 'interactivePromotions'))) return { reason: 'off' };
	const secret = process.env.CONTENT_SIGNING_SECRET;
	const origin = framesOrigin();
	if (!secret || !origin) return { reason: 'not-set-up' };
	const preview = await ctx.db
		.query('interactivePreviews')
		.withIndex('by_template', (q) => q.eq('templateId', templateId))
		.unique();
	if (preview === null) return { reason: 'none' };
	const gone = firstWithdrawn(preview.manifest);
	if (gone !== null) return { reason: 'withdrawn', component: gone };
	const query = new URLSearchParams({
		v: preview.version,
		e: String(expires),
		s: await signContentLink(
			secret,
			previewClaims({ templateId, version: preview.version, expires }),
			'interactive-preview'
		)
	});
	return {
		url: `${origin}${previewFramePathPrefix}${templateId}?${query}`,
		expires,
		version: preview.version
	};
}

/** The first component, as `name@version`, that isn't live in the registry, or null. */
export function firstWithdrawn(manifest: Manifest) {
	const gone = manifest.find((component) => !manifestIsLive([component]));
	return gone ? `${gone.name}@${gone.version}` : null;
}
