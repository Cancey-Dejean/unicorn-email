'use client';

import { useConvexAuth, useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';

/**
 * The publisher the studio acts for: the caller's first, by name. Switching between publishers
 * comes with teams (Phase 7). Undefined while loading or skipped, null when the caller has none.
 * It needs the caller's token, so it waits until Convex has it: asked for sooner, as New
 * promotion in the header could be right after the page loads, it would fail. `enabled` false
 * skips it too.
 */
export function useStudioPublisher(enabled = true) {
	const { isAuthenticated } = useConvexAuth();
	const publishers = useQuery(api.studio.publishers, enabled && isAuthenticated ? {} : 'skip');
	if (publishers === undefined) return undefined;
	return publishers[0] ?? null;
}
