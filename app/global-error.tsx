'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

// Replaces the root layout when that fails, so it has none of the app's styles or providers.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
	useEffect(() => {
		Sentry.captureException(error);
	}, [error]);
	return (
		<html lang="en">
			<body style={{ colorScheme: 'light dark', fontFamily: 'system-ui', padding: '2rem' }}>
				<title>Something went wrong · Unicorn Email</title>
				<h1 style={{ fontSize: '1.25rem' }}>Something went wrong</h1>
				<p>Unicorn Email couldn’t load this page. Your account and data are safe.</p>
				<button onClick={() => retry()}>Try again</button>
			</body>
		</html>
	);
}
