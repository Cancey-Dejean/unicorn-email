'use client';

// Registers the app's service worker (public/sw.js) on every page, so the inbox opens offline
// (issue 73) and browser notifications keep working (issue 71), and starts listening for the
// browser's install prompt, which it fires once, early.
import { useEffect } from 'react';
import { listenForInstall } from '@/lib/offline/install';

listenForInstall();

export function AppWorker() {
	useEffect(() => {
		if (!('serviceWorker' in navigator)) return;
		navigator.serviceWorker
			.register('/sw.js', { scope: '/', updateViaCache: 'none' })
			.catch((error: unknown) => console.error('Could not register the app worker', error));
	}, []);
	return null;
}
