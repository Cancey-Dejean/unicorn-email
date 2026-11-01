import * as Sentry from '@sentry/nextjs';
import { sentryOptions } from '@/lib/error-reporting';

// Server errors go to Sentry (issue 59). Errors inside Convex functions don't pass through here:
// reporting those needs Convex Pro. See docs/production.md.
export function register() {
	Sentry.init(sentryOptions);
}

export const onRequestError = Sentry.captureRequestError;
