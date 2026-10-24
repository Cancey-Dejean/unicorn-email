import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

// Every route is public for now; issue 33 adds the guarded route groups. Without Clerk keys
// (see .env.example) requests pass straight through, so the app still runs.
export default process.env.CLERK_SECRET_KEY ? clerkMiddleware() : () => NextResponse.next();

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
