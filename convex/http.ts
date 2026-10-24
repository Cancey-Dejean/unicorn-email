import { httpRouter } from 'convex/server';
import { internal } from './_generated/api';
import { httpAction } from './_generated/server';
import { profileFromClerk, verifyClerkWebhook } from './lib/clerk';

const http = httpRouter();

/**
 * Clerk's user webhook (issue 32). In the Clerk dashboard, point an endpoint at
 * `<NEXT_PUBLIC_CONVEX_SITE_URL>/clerk-users-webhook`, subscribe it to `user.created` and
 * `user.updated`, and set its signing secret on the deployment as `CLERK_WEBHOOK_SECRET`.
 *
 * `user.deleted` is acknowledged and ignored: a deleted Clerk user can't get a token, and the
 * row stays because audit events and publishers point at it.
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
		return new Response(null, { status: 200 });
	})
});

export default http;
