'use client';

// Whether this device is online (issue 73), as the browser reports it. Server rendering, and the
// first render after it, count as online, so the page hydrates the same either way.
import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
	window.addEventListener('online', onChange);
	window.addEventListener('offline', onChange);
	return () => {
		window.removeEventListener('online', onChange);
		window.removeEventListener('offline', onChange);
	};
}

export function useOnline() {
	return useSyncExternalStore(
		subscribe,
		() => navigator.onLine,
		() => true
	);
}
