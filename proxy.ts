import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { accessFor, landingPath } from '@/lib/access';

// The private areas: the subscriber's inbox, Subscriptions, Account and Guides, the studio and a
// brand's Activity, and admin's
// Applications (`/admin`), Moderation and Users. Brands
// (`/brands`) is open to everyone, and `/discover` redirects there (`next.config.ts`).
// Signed-out requests go to sign-in and come back afterwards; which persona may open which area
// is checked by each route group's layout (`AppShell`), and again by every Convex function
// behind it (PLAN.md, "Authorization rules").
const isPrivate = createRouteMatcher([
	'/inbox(.*)',
	'/subscriptions(.*)',
	'/account',
	'/guides',
	'/welcome',
	'/apply',
	'/studio(.*)',
	'/activity',
	'/admin(.*)',
	'/moderation(.*)',
	'/users(.*)'
]);

export default clerkMiddleware(async (auth, request) => {
	if (isPrivate(request)) {
		await auth.protect();
		return;
	}
	// Persona landing: a signed-in visitor to `/` goes straight to their area.
	if (request.nextUrl.pathname === '/') {
		const { userId, getToken } = await auth();
		if (!userId) return;
		const access = await accessFor(await getToken({ template: 'convex' }));
		return NextResponse.redirect(new URL(landingPath(access), request.url));
	}
});

export const config = {
	matcher: [
		// Skip Next.js internals and static files, unless found in search params
		'/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
		// Always run for API routes
		'/(api|trpc)(.*)',
		// Always run for Clerk's frontend API routes
		'/__clerk/(.*)'
	]
};
