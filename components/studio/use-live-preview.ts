'use client';

import { useEffect, useState } from 'react';
import { createLatestRunner } from '@/lib/latest-runner';
import type { PromotionSource } from '@/lib/promotion-document';

/** How long typing has to pause before the frame reloads. */
export const previewDelay = 300;

/**
 * What the live preview shows for `source`: the latest edit, once typing pauses. Each change
 * replaces any update still waiting, so the frame reloads once per pause rather than per key and
 * never goes back to an older version. Tailwind compilation (issue 43) joins the run here.
 */
export function useLivePreview(source: PromotionSource | null): PromotionSource | null {
	const [shown, setShown] = useState(source);
	const [runner] = useState(() =>
		createLatestRunner<PromotionSource, PromotionSource>({
			delay: previewDelay,
			run: (next) => next,
			onResult: setShown
		})
	);

	useEffect(() => {
		if (source) runner.schedule(source);
		return () => runner.cancel();
	}, [runner, source]);

	// Until the first run reports (the template has only just loaded), show the source itself.
	return shown ?? source;
}
