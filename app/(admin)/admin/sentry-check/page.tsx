'use client';

// TEMPORARY (issue 59): throws a real error from the app's own code, so the live site can show
// that Sentry gets it with a readable stack trace. Remove once that's confirmed.
import { SiteHeader } from '@/components/site-header';
import { Button } from '@/components/ui/button';

function throwSentryCheckError(): never {
	throw new Error('Sentry stack trace check from /admin/sentry-check (safe to resolve)');
}

export default function SentryCheckPage() {
	return (
		<>
			<SiteHeader title="Sentry check" />
			<div className="mx-auto max-w-3xl px-4 py-8">
				<p className="text-sm text-muted-foreground">
					Throws an error in the browser for Sentry to report. Its stack trace should point at this
					file.
				</p>
				<Button className="mt-4" variant="destructive" onClick={throwSentryCheckError}>
					Throw a test error
				</Button>
			</div>
		</>
	);
}
