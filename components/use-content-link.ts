'use client';

import { useState } from 'react';
import { linkWindowNow } from '@/convex/lib/contentLinkWindow';

/**
 * The hour on this device, as the content-link queries take it (`linkExpiry`), fixed for each
 * `key` (the delivery or promotion shown). A link only has to be valid when the frame loads, so
 * it isn't renewed while the same promotion stays open: renewing would reload the frame and lose
 * the reader's place. Another promotion gets the hour it was opened in.
 */
export function useLinkWindow(key: string) {
	const [current, setCurrent] = useState(() => ({ key, window: linkWindowNow() }));
	if (current.key === key) return current.window;
	const next = { key, window: linkWindowNow() };
	setCurrent(next);
	return next.window;
}

/**
 * The props `PromotionFrame` takes from a content-link query's result: still loading, a link, or
 * none (render in place).
 */
export function frameSource(link: { url: string } | null | undefined) {
	return { pending: link === undefined, src: link?.url ?? null };
}
