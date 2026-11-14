import { httpRouter } from 'convex/server';
import { internal } from './_generated/api';
import { httpAction } from './_generated/server';
import { profileFromClerk, verifyClerkWebhook } from './lib/clerk';
import { contentPathPrefix, verifyContentLink } from './lib/contentLinks';
import { contentResponseHeaders } from './lib/contentOrigin';
import { buildPromotionDocument } from './lib/promotionDocument';

const http = httpRouter();

/**
 * Clerk's user webhook (issue 32). In the Clerk dashboard, point an endpoint at
 * `<NEXT_PUBLIC_CONVEX_SITE_URL>/clerk-users-webhook`, subscribe it to `user.created`,
 * `user.updated` and `user.deleted`, and set its signing secret on the deployment as
 * `CLERK_WEBHOOK_SECRET`. `user.deleted` erases the person's data, as deleting from Account does
 * (issue 57), for a user deleted in Clerk itself.
 */
http.route({
	path: '/clerk-users-webhook',
	method: 'POST',
	handler: httpAction(async (ctx, request) => {
		// auth: public — Clerk calls this; the Svix signature is what's checked.
		const secret = process.env.CLERK_WEBHOOK_SECRET;
		if (!secret) return new Response('CLERK_WEBHOOK_SECRET is not set', { status: 500 });

		const event = await verifyClerkWebhook(request, secret);
		if (event === null) return new Response('Invalid signature', { status: 400 });

		if (event.type === 'user.created' || event.type === 'user.updated') {
			await ctx.runMutation(internal.users.upsertFromClerk, {
				clerkId: event.data.id,
				...profileFromClerk(event.data)
			});
		}
		if (event.type === 'user.deleted') {
			await ctx.runMutation(internal.account.eraseDeletedClerkUser, { clerkId: event.data.id });
		}
		return new Response(null, { status: 200 });
	})
});

/**
 * Asset files (issue 46), at the stable URL templates use: `<site URL>/assets/<asset ID>`. Public,
 * because readers' promotion frames load them without signing in; the IDs aren't guessable.
 * Served with the type found on upload, and headers that stop a browser treating the file as a
 * page.
 */
http.route({
	pathPrefix: '/assets/',
	method: 'GET',
	handler: httpAction(async (ctx, request) => {
		// auth: public — promotion images; see above.
		const assetId = new URL(request.url).pathname.slice('/assets/'.length);
		const asset = await ctx.runQuery(internal.assets.servable, { assetId });
		const file = asset && (await ctx.storage.get(asset.storageId));
		if (!asset || !file) return new Response('Not found', { status: 404 });
		return new Response(file, {
			headers: {
				'Content-Type': asset.contentType,
				// An asset's file never changes: a new upload is a new asset.
				'Cache-Control': 'public, max-age=31536000, immutable',
				'X-Content-Type-Options': 'nosniff',
				'Content-Security-Policy': "default-src 'none'; sandbox",
				'Cross-Origin-Resource-Policy': 'cross-origin'
			}
		});
	})
});

/**
 * The content origin (issue 61, ADR-002): a published promotion's document at
 * `<site URL>/content/<artifact ID>?p=<promotion ID>&e=<expires>&s=<signature>`, for the reader's
 * frame. The Convex site is a different site from the app, so the browser sends it none of the
 * app's cookies, and nothing here reads or sets any. Only a link signed by `inbox.contentLink` or
 * `brands.contentLink`, which check the reader may see the promotion, is served.
 */
http.route({
	pathPrefix: contentPathPrefix,
	method: 'GET',
	handler: httpAction(async (ctx, request) => {
		// auth: signed link — the signature, made by queries that checked access, is what's checked.
		const secret = process.env.CONTENT_SIGNING_SECRET;
		const site = process.env.CONVEX_SITE_URL;
		const frameAncestors = process.env.CONTENT_FRAME_ANCESTORS;
		if (!secret || !site || !frameAncestors) {
			return new Response('The content origin is not set up', { status: 500 });
		}
		const url = new URL(request.url);
		const claims = {
			artifactId: url.pathname.slice(contentPathPrefix.length),
			promotionId: url.searchParams.get('p') ?? '',
			expires: Number(url.searchParams.get('e'))
		};
		const now = Date.now();
		if (!(await verifyContentLink(secret, claims, url.searchParams.get('s') ?? '', now))) {
			return new Response('This link has expired or is not valid', {
				status: 403,
				headers: { 'Cache-Control': 'no-store' }
			});
		}
		const content = await ctx.runQuery(internal.promotions.servableContent, {
			promotionId: claims.promotionId,
			artifactId: claims.artifactId
		});
		if (content === null || 'removed' in content) {
			return new Response(content === null ? 'Not found' : 'This promotion was removed', {
				status: content === null ? 404 : 410,
				headers: { 'Cache-Control': 'no-store' }
			});
		}
		return new Response(buildPromotionDocument(content, site), {
			headers: contentResponseHeaders({
				assetOrigin: site,
				frameAncestors,
				expires: claims.expires,
				now
			})
		});
	})
});

export default http;
