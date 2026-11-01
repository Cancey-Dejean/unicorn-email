import type { ErrorEvent, EventHint } from '@sentry/nextjs';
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
 */
export const sentryOptions = {
	dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
	environment: process.env.NEXT_PUBLIC_VERCEL_ENV,
	tracesSampleRate: 0,
	sendDefaultPii: false,
	beforeSend: dropExpectedErrors
};
