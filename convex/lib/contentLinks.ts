import { v } from 'convex/values';
import type { QueryCtx } from '../_generated/server';
import { isEnabled } from '../featureFlags';
import { contentLinkWindowMs, previewLinkWindowMs } from './contentLinkWindow';

// Signed links to the content origin (issue 61, ADR-002). A promotion's published document is
// served by the Convex site (`/content/…`), a different site from the app, so the browser never
// sends it the app's cookies. Each link is signed for one promotion's artifact and expires, and is
// only issued to someone allowed to read that promotion: a link copied out of the page stops
// working, and an unpublished or private promotion can't be read by guessing IDs.

export { contentLinkWindowMs, previewLinkWindowMs };

/** A link stays valid for one to two hours: until the end of the hour after it was issued. */
const windowsValid = 2;

/** Leeway for a reader's clock running a little fast or slow. */
const clockSkewMs = 5 * 60 * 1000;

export type ContentLinkClaims = {
	promotionId: string;
	artifactId: string;
	/** When the link stops working, in milliseconds since the epoch. */
	expires: number;
};

/**
 * When a link issued for the reader's `window` (`Math.floor(Date.now() / contentLinkWindowMs)`
 * on their device) expires, or null when that window isn't the current one, give or take one.
 * The client sends the window rather than the server reading the clock, so a query's result
 * stays the same, and cached, for the whole hour.
 */
export function linkExpiry(window: number, now: number): number | null {
	if (!Number.isInteger(window)) return null;
	if (Math.abs(window - Math.floor(now / contentLinkWindowMs)) > 1) return null;
	return (window + windowsValid) * contentLinkWindowMs;
}

/**
 * When a studio preview link issued for the member's preview `window`
 * (`Math.floor(Date.now() / previewLinkWindowMs)`) expires, or null when that window isn't the
 * current one, give or take one. As with `linkExpiry`, the client sends the window so the query
 * stays cached for it.
 */
export function previewLinkExpiry(window: number, now: number): number | null {
	if (!Number.isInteger(window)) return null;
	if (Math.abs(window - Math.floor(now / previewLinkWindowMs)) > 1) return null;
	return (window + windowsValid) * previewLinkWindowMs;
}

/**
 * What a link is for. The purpose is part of what is signed, so a link to the static content
 * origin can't be used on the interactive one (ADR-004), or the other way round, and a studio
 * preview link (`interactive-preview`, issue 77) is accepted by neither.
 */
export type LinkPurpose = 'content' | 'interactive' | 'interactive-preview';

const message = (purpose: LinkPurpose, { promotionId, artifactId, expires }: ContentLinkClaims) =>
	`${purpose}-link:v1|${promotionId}|${artifactId}|${expires}`;

function hmacKey(secret: string, use: 'sign' | 'verify') {
	return crypto.subtle.importKey(
		'raw',
		new TextEncoder().encode(secret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		[use]
	);
}

const toHex = (bytes: ArrayBuffer) =>
	Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');

function fromHex(hex: string): Uint8Array<ArrayBuffer> | null {
	if (!/^(?:[0-9a-f]{2})+$/.test(hex)) return null;
	const bytes = new Uint8Array(hex.length / 2);
	for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
	return bytes;
}

/** HMAC-SHA-256 of the claims with `secret`, as lowercase hex. */
export async function signContentLink(
	secret: string,
	claims: ContentLinkClaims,
	purpose: LinkPurpose = 'content'
) {
	const key = await hmacKey(secret, 'sign');
	return toHex(
		await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message(purpose, claims)))
	);
}

/**
 * Whether `signature` was made with `secret` for exactly these claims, and the link hasn't
 * expired or been dated further ahead than a link is ever issued for.
 */
export async function verifyContentLink(
	secret: string,
	claims: ContentLinkClaims,
	signature: string,
	now: number,
	purpose: LinkPurpose = 'content'
) {
	if (!Number.isSafeInteger(claims.expires) || claims.expires <= now) return false;
	const windowMs = purpose === 'interactive-preview' ? previewLinkWindowMs : contentLinkWindowMs;
	if (claims.expires > now + windowsValid * windowMs + clockSkewMs) return false;
	const bytes = fromHex(signature);
	if (bytes === null) return false;
	const key = await hmacKey(secret, 'verify');
	// `verify` compares in constant time.
	return crypto.subtle.verify(
		'HMAC',
		key,
		bytes,
		new TextEncoder().encode(message(purpose, claims))
	);
}

/** The path the content origin serves a promotion's document at. */
export const contentPathPrefix = '/content/';

/**
 * The path the Convex site serves an interactive promotion's content at, as JSON, to the frames
 * server on the third origin (ADR-004), which builds the document around it.
 */
export const interactivePathPrefix = '/interactive/';

/**
 * Where, under `interactivePathPrefix`, a studio preview's content is served (issue 77):
 * `/interactive/preview/<template ID>`. A Convex ID never contains `/`, so it can't be mistaken
 * for an artifact's.
 */
export const interactivePreviewPathPrefix = `${interactivePathPrefix}preview/`;

/**
 * A signed link to a promotion's document on the content origin, or null when the
 * `contentOrigin` flag is off or the deployment has no `CONTENT_SIGNING_SECRET` or site URL. The
 * frame then renders the promotion in place, so turning the flag off is the rollback (issue 62).
 */
export async function signedContentLink(ctx: QueryCtx, claims: ContentLinkClaims) {
	const secret = process.env.CONTENT_SIGNING_SECRET;
	const site = process.env.CONVEX_SITE_URL;
	if (!secret || !site || !(await isEnabled(ctx, 'contentOrigin'))) return null;
	const query = new URLSearchParams({
		p: claims.promotionId,
		e: String(claims.expires),
		s: await signContentLink(secret, claims)
	});
	return {
		url: `${site}${contentPathPrefix}${claims.artifactId}?${query}`,
		expires: claims.expires
	};
}

/** What the link queries return: the link, and when to ask for a new one. */
export const contentLinkResult = v.union(
	v.null(),
	v.object({ url: v.string(), expires: v.number() })
);
