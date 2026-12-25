import * as React from 'react';

/** Whether a media query matches, kept up to date. False while rendering on the server. */
export function useMediaQuery(query: string) {
	const subscribe = React.useCallback(
		(onChange: () => void) => {
			const mql = window.matchMedia(query);
			mql.addEventListener('change', onChange);
			return () => mql.removeEventListener('change', onChange);
		},
		[query]
	);
	return React.useSyncExternalStore(
		subscribe,
		() => window.matchMedia(query).matches,
		() => false
	);
}

/** True below the `md` breakpoint. False while rendering on the server. */
export function useIsMobile() {
	return useMediaQuery('(max-width: 767px)');
}
