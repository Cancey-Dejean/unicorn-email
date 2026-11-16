'use client';

import { useConvexAuth, useQuery } from 'convex/react';
import { useSyncExternalStore } from 'react';
import { api } from '@/convex/_generated/api';

// Which publisher the studio acts for (issue 69): the one picked in the sidebar's switcher,
// remembered in this browser, or else the caller's first by name. The choice only picks among
// the caller's own publishers; every Convex function checks membership again.

const storageKey = 'studio-publisher';
const changed = 'studio-publisher-change';

function read() {
	try {
		return localStorage.getItem(storageKey);
	} catch {
		return null;
	}
}

function subscribe(onChange: () => void) {
	window.addEventListener(changed, onChange);
	window.addEventListener('storage', onChange);
	return () => {
		window.removeEventListener(changed, onChange);
		window.removeEventListener('storage', onChange);
	};
}

/** Work as another of the caller's publishers, everywhere in the studio. */
export function chooseStudioPublisher(publisherId: string) {
	try {
		localStorage.setItem(storageKey, publisherId);
	} catch {
		// Storage blocked: the choice lasts until the page reloads.
	}
	window.dispatchEvent(new Event(changed));
}

/** The caller's publishers, with the one the studio acts for. */
export function useStudioPublishers(enabled = true) {
	const { isAuthenticated } = useConvexAuth();
	const chosen = useSyncExternalStore(subscribe, read, () => null);
	const publishers = useQuery(api.studio.publishers, enabled && isAuthenticated ? {} : 'skip');
	if (publishers === undefined) return undefined;
	return {
		publishers,
		current: publishers.find((p) => p._id === chosen) ?? publishers[0] ?? null
	};
}

/**
 * The publisher the studio acts for. Undefined while loading or skipped, null when the caller has
 * none. It needs the caller's token, so it waits until Convex has it: asked for sooner, as New
 * promotion in the header could be right after the page loads, it would fail. `enabled` false
 * skips it too.
 */
export function useStudioPublisher(enabled = true) {
	return useStudioPublishers(enabled)?.current;
}
