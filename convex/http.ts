import { httpRouter } from 'convex/server';
import { internal } from './_generated/api';
import { httpAction, type ActionCtx } from './_generated/server';
import { profileFromClerk, verifyClerkWebhook } from './lib/clerk';
import {
	contentPathPrefix,
	interactivePathPrefix,
	interactivePreviewPathPrefix,
	verifyContentLink
} from './lib/contentLinks';
import { contentResponseHeaders } from './lib/contentOrigin';
import { framesOrigin, manifestIsLive, previewClaims } from './lib/interactiveLinks';
import { unsubscribePath } from './lib/notifications';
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

/**
 * Interactive promotions (ADR-004, issues 75 and 76): an interactive artifact's sanitized content
 * and checked manifest as JSON, at
 * `<site URL>/interactive/<artifact ID>?p=<promotion ID>&e=<expires>&s=<signature>`, for the
 * frames server on the third origin, which builds the document and serves it to the reader's
 * frame. The reader's link is passed through, so the frames server holds no secret: this checks
 * it, signed for the interactive purpose, so a content-origin link isn't accepted here. With the
 * `interactivePromotions` flag off, nothing is served; a promotion taken down, or one using a
 * component version withdrawn from the registry, answers 410.
 */
http.route({
	pathPrefix: interactivePathPrefix,
	method: 'GET',
	handler: httpAction(async (ctx, request) => {
		// auth: signed link — the signature, made by queries that checked access, is what's checked.
		const noStore = { 'Cache-Control': 'no-store' };
		const secret = process.env.CONTENT_SIGNING_SECRET;
		if (
			!secret ||
			!(await ctx.runQuery(internal.featureFlags.enabled, { name: 'interactivePromotions' }))
		) {
			return new Response('Not found', { status: 404, headers: noStore });
		}
		const url = new URL(request.url);
		if (url.pathname.startsWith(interactivePreviewPathPrefix)) {
			return await servePreview(ctx, url, secret);
		}
		const claims = {
			artifactId: url.pathname.slice(interactivePathPrefix.length),
			promotionId: url.searchParams.get('p') ?? '',
			expires: Number(url.searchParams.get('e'))
		};
		const now = Date.now();
		const signature = url.searchParams.get('s') ?? '';
		if (!(await verifyContentLink(secret, claims, signature, now, 'interactive'))) {
			return new Response('This link has expired or is not valid', {
				status: 403,
				headers: noStore
			});
		}
		const content = await ctx.runQuery(internal.promotions.servableContent, {
			promotionId: claims.promotionId,
			artifactId: claims.artifactId
		});
		// Only an interactive artifact is served here; a static one belongs on the content origin.
		if (content === null || ('html' in content && content.manifest === undefined)) {
			return new Response('Not found', { status: 404, headers: noStore });
		}
		if ('removed' in content) {
			return new Response('This promotion was removed', { status: 410, headers: noStore });
		}
		// The kill switch for one component: a version withdrawn from the registry since this link
		// was issued is never served again, and the reader's next link is the static version.
		if (content.manifest === undefined || !manifestIsLive(content.manifest)) {
			return new Response('This promotion was withdrawn', { status: 410, headers: noStore });
		}
		return Response.json(
			{ html: content.html, css: content.css, manifest: content.manifest },
			{
				headers: {
					'Cache-Control': `private, max-age=${Math.max(0, Math.floor((claims.expires - now) / 1000))}`,
					'X-Content-Type-Options': 'nosniff'
				}
			}
		);
	})
});

/**
 * A studio preview (ADR-004, issue 77): a draft's prepared content, at
 * `<site URL>/interactive/preview/<template ID>?v=<version>&e=<expires>&s=<signature>`, for the
 * frames server's preview path. The link was issued by `templates.interactivePreviewLink` to a
 * member, signed for the `interactive-preview` purpose, and names the preview's version, so it
 * stops working as soon as the draft's preview changes. Never cached. The flag is checked by the
 * caller; this also needs `FRAMES_ORIGIN`, since a preview is only ever shown on the frames
 * server.
 */
async function servePreview(ctx: ActionCtx, url: URL, secret: string) {
	const noStore = { 'Cache-Control': 'no-store' };
	if (framesOrigin() === null) return new Response('Not found', { status: 404, headers: noStore });
	const templateId = url.pathname.slice(interactivePreviewPathPrefix.length);
	const version = url.searchParams.get('v') ?? '';
	const expires = Number(url.searchParams.get('e'));
	const signature = url.searchParams.get('s') ?? '';
	const claims = previewClaims({ templateId, version, expires });
	if (!(await verifyContentLink(secret, claims, signature, Date.now(), 'interactive-preview'))) {
		return new Response('This link has expired or is not valid', { status: 403, headers: noStore });
	}
	const preview = await ctx.runQuery(internal.templates.servablePreview, { templateId, version });
	if (preview === null) return new Response('Not found', { status: 404, headers: noStore });
	if (!manifestIsLive(preview.manifest)) {
		return new Response('A component was withdrawn', { status: 410, headers: noStore });
	}
	return Response.json(
		{ html: preview.html, css: preview.css, manifest: preview.manifest },
		{ headers: { ...noStore, 'X-Content-Type-Options': 'nosniff' } }
	);
}

/** A small page for the emails' unsubscribe link. Publishers never see it. */
function unsubscribePage(heading: string, body: string, form?: string) {
	const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${heading} · Unicorn Email</title><style>body{font-family:system-ui,sans-serif;max-width:28rem;margin:4rem auto;padding:0 1rem;color:#171717;line-height:1.5}p{color:#525252}button{font:inherit;padding:.6rem 1.1rem;border:0;border-radius:6px;background:#171717;color:#fff;cursor:pointer}</style></head><body><h1>${heading}</h1><p>${body}</p>${form ?? ''}</body></html>`;
	return new Response(html, {
		headers: {
			'Content-Type': 'text/html; charset=utf-8',
			'Cache-Control': 'no-store',
			'Referrer-Policy': 'no-referrer',
			'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'"
		}
	});
}

const tokenPattern = /^[0-9a-f]{64}$/;

/**
 * The notification emails' unsubscribe link (issue 71), signed out. Opening it asks first, so a mail
 * scanner following links turns nothing off; mail apps' one-click unsubscribe POSTs, per
 * RFC 8058. Either way only the emails stop: follows and browser notifications stay.
 */
http.route({
	path: unsubscribePath,
	method: 'GET',
	handler: httpAction(async (_ctx, request) => {
		// auth: public — the token in the link is what's checked, when the form is sent.
		const token = new URL(request.url).searchParams.get('token') ?? '';
		if (!tokenPattern.test(token)) {
			return unsubscribePage(
				'That link didn’t work',
				'Turn email notifications off in Unicorn Email, under Subscriptions.'
			);
		}
		return unsubscribePage(
			'Turn off email notifications?',
			'You’ll stop getting emails about what arrives. You still follow everyone, and promotions still arrive in your inbox.',
			`<form method="post"><input type="hidden" name="token" value="${token}"><button type="submit">Turn off emails</button></form>`
		);
	})
});

http.route({
	path: unsubscribePath,
	method: 'POST',
	handler: httpAction(async (ctx, request) => {
		// auth: public — the token, which only the email's recipient has, is what's checked.
		const url = new URL(request.url);
		let token = url.searchParams.get('token') ?? '';
		if (!token) {
			const form = await request.formData().catch(() => null);
			const field = form?.get('token');
			token = typeof field === 'string' ? field : '';
		}
		const done = tokenPattern.test(token)
			? await ctx.runMutation(internal.notifications.unsubscribeDigest, { token })
			: false;
		return done
			? unsubscribePage(
					'Email notifications are off',
					'You still follow everyone, and promotions still arrive in your inbox. Turn them back on in Subscriptions, under Notification settings.'
				)
			: unsubscribePage(
					'That link didn’t work',
					'Turn email notifications off in Unicorn Email, under Subscriptions.'
				);
	})
});

export default http;
