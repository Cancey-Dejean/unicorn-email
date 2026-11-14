import type { ErrorEvent, EventHint, init } from '@sentry/nextjs';
import { ConvexError } from 'convex/values';

/**
 * A `ConvexError` is a refusal the app expects and explains on screen, such as `RATE_LIMITED` or
 * `FORBIDDEN`, so it isn't reported. Anything else Convex throws reaches the browser as a plain
 * `Error`.
 */
export function dropExpectedErrors(event: ErrorEvent, hint: EventHint) {
	return hint.originalException instanceof ConvexError ? null : event;
}

/**
 * Sentry's settings for the browser and the server (issue 59). Without a DSN, as in development
 * and CI, it sends nothing. Errors only: no tracing or session replay, and no personal data.
 *
 * Tracing stays off because no sample rate is set. A rate of 0 would still turn it on.
 * SDK v11 collects user details, cookies (including Clerk's session), headers, bodies, query
 * strings and local variables by default, so each is turned off here. Stack traces keep their
 * source lines.
 */
export const sentryOptions = {
	dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
	environment: process.env.NEXT_PUBLIC_VERCEL_ENV,
	dataCollection: {
		userInfo: false,
		cookies: false,
		httpHeaders: false,
		httpBodies: [],
		urlQueryParams: false,
		stackFrameVariables: false,
		databaseQueryData: false,
		queues: false,
		graphQL: { document: false, variables: false },
		genAI: { inputs: false, outputs: false },
		mcp: { inputs: false, outputs: false }
	},
	beforeSend: dropExpectedErrors
} satisfies Parameters<typeof init>[0];
