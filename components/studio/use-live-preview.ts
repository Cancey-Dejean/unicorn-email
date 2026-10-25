'use client';

import { useEffect, useRef, useState } from 'react';
import { usesTailwind, type TailwindProblem } from '@/convex/lib/tailwind';
import { createLatestRunner } from '@/lib/latest-runner';
import type { PromotionSource } from '@/lib/promotion-document';
import { sanitizedForPreview } from '@/lib/sanitized-preview';
import { compileInWorker } from '@/lib/tailwind/compile';

/** How long typing has to pause before the frame reloads. */
export const previewDelay = 300;

export type LivePreview = {
	/** What the frame shows: compiled with Tailwind when the CSS imports it, then sanitized. */
	promotion: PromotionSource | null;
	/**
	 * Tailwind for the CSS it was run on: what it compiled to, or why it didn't. `compiled` is
	 * null, with no problems, when the CSS doesn't use Tailwind.
	 */
	tailwind: { css: string; compiled: string | null; problems: TailwindProblem[] };
};

const noProblems = { css: '', compiled: null, problems: [] };

/**
 * The live preview for `source`: the latest edit, sanitized as it would be stored, once typing
 * pauses. Each change replaces any update still waiting, so the frame reloads once per pause
 * rather than per key and never goes back to an older version. Tailwind compiles in a Web
 * Worker (issue 43); while the CSS has a problem, the frame keeps the last version that
 * compiled, and the problem is reported.
 */
export function useLivePreview(source: PromotionSource | null): LivePreview {
	const [preview, setPreview] = useState<LivePreview>(() => ({
		promotion: source && sanitizedForPreview(source),
		tailwind: noProblems
	}));
	const [runner] = useState(() => {
		// The last CSS Tailwind compiled, shown while a newer edit doesn't compile.
		let lastCompiled: string | null = null;
		return createLatestRunner<PromotionSource, LivePreview>({
			delay: previewDelay,
			run: async (next, signal) => {
				if (!usesTailwind(next.css)) {
					lastCompiled = null;
					return {
						promotion: sanitizedForPreview(next),
						tailwind: { css: next.css, compiled: null, problems: [] }
					};
				}
				const result = await compileInWorker(next, signal);
				if (result?.ok) lastCompiled = result.css;
				const css = result?.ok ? result.css : (lastCompiled ?? '');
				return {
					promotion: sanitizedForPreview({ html: next.html, css }),
					tailwind: {
						css: next.css,
						compiled: result?.ok ? result.css : null,
						problems: result?.ok === false ? result.problems : []
					}
				};
			},
			onResult: setPreview
		});
	});

	// The first source (the template has just loaded) runs straight away; edits wait for a pause.
	const started = useRef(false);
	useEffect(() => {
		if (!source) return;
		runner.schedule(source, { immediate: !started.current });
		started.current = true;
		return () => runner.cancel();
	}, [runner, source]);

	// Until the first run reports, show the source sanitized (Tailwind source shows unstyled).
	if (preview.promotion || !source) return preview;
	return { promotion: sanitizedForPreview(source), tailwind: noProblems };
}
