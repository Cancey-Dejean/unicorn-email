'use client';

import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';

/**
 * The publisher the studio acts for: the caller's first, by name. Switching between publishers
 * comes with teams (Phase 7). Undefined while loading or skipped, null when the caller has none.
 * Needs the caller's token, so skip it (`enabled` false) until Convex has it.
 */
export function useStudioPublisher(enabled = true) {
	const publishers = useQuery(api.studio.publishers, enabled ? {} : 'skip');
	if (publishers === undefined) return undefined;
	return publishers[0] ?? null;
}
