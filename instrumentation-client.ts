import * as Sentry from '@sentry/nextjs';
import { sentryOptions } from '@/lib/error-reporting';

// Browser errors go to Sentry (issue 59). The error pages and the app's failure handlers already
// log with `console.error`, so capturing that level reports them all from here.
Sentry.init({
	...sentryOptions,
	integrations: [Sentry.captureConsoleIntegration({ levels: ['error'] })]
});
