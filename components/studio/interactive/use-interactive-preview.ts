'use client';

// The studio's interactive preview of a draft (ADR-004, issue 77). Once typing pauses it has the
// server prepare the draft (`templates.preparePreview`, which runs `prepareInteractive` and keeps
// one row per template), and reads a short-lived link to that preview on the frames server
// (`templates.interactivePreviewLink`, live). The frame on that link runs the real runtime and
// tells the studio what it did.
//
// Only used while the `interactivePromotions` flag is on, so a deployment without these functions
// (dev, until it is pushed) is never asked for them.
import { useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { previewWindowNow } from '@/convex/lib/contentLinkWindow';
import type { PreviewMessage } from '@/lib/interactive/bridge';
import type { PlacedComponent } from '@/lib/interactive/studio';

/** How long typing pauses before the preview is prepared again. */
export const preparePreviewDelay = 1000;
/** How long the frame has to report before the studio says it didn't start. */
export const previewStartTimeout = 8000;

export type RuntimeStatus = Extract<PreviewMessage, { type: 'status' }>;

/** What the canvas shows for the Interactive version, and what the line under it says. */
export type InteractivePreviewState =
	/** The frame on the frames server, and what its runtime has said so far. */
	| { kind: 'frame'; url: string; status: RuntimeStatus | 'starting' | 'silent' }
	/** The draft doesn't pass `prepareInteractive`: nothing mounts. */
	| { kind: 'refused'; problem: string }
	/** A component's version was withdrawn: readers get the static version. */
	| { kind: 'withdrawn'; component: string }
	/** Being prepared, or the preview can't load here and why. */
	| { kind: 'unavailable'; reason: 'preparing' | 'not-set-up' | 'clock' | 'off' };

function problemFrom(error: unknown) {
	if (error instanceof ConvexError) {
		const code = (error.data as { code?: string } | null)?.code;
		if (code === 'RATE_LIMITED') return 'The preview is being prepared too often; it’ll catch up';
		if (code === 'TOO_LARGE' || code === 'TOO_MANY_COMPONENTS') return 'The draft is too large';
	}
	return 'The preview couldn’t be prepared';
}

export function useInteractivePreview({
	templateId,
	enabled,
	html,
	css,
	manifest
}: {
	templateId: Id<'templates'>;
	/** The flag is on, the draft is interactive and its Interactive version is showing. */
	enabled: boolean;
	html: string;
	/** The CSS as compiled for the preview, or null while Tailwind has a problem. */
	css: string | null;
	manifest: readonly PlacedComponent[];
}): {
	state: InteractivePreviewState;
	onStatus: (status: RuntimeStatus) => void;
} {
	const prepare = useMutation(api.templates.preparePreview);
	const [problem, setProblem] = useState<string | null>(null);
	const latest = useRef(0);
	const key = enabled && css !== null ? JSON.stringify([html, css, manifest]) : null;

	useEffect(() => {
		if (key === null) return;
		const run = ++latest.current;
		const timer = setTimeout(() => {
			const [h, c, m] = JSON.parse(key) as [string, string, PlacedComponent[]];
			prepare({ templateId, html: h, css: c, manifest: m }).then(
				(result) => {
					if (run === latest.current) setProblem(result.ok ? null : (result.problems[0] ?? ''));
				},
				(error: unknown) => {
					if (run === latest.current) setProblem(problemFrom(error));
				}
			);
		}, preparePreviewDelay);
		return () => clearTimeout(timer);
	}, [key, prepare, templateId]);

	// The link is issued per five minutes; ask again when the window turns.
	const [previewWindow, setPreviewWindow] = useState(previewWindowNow);
	useEffect(() => {
		if (!enabled) return;
		const tick = setInterval(() => setPreviewWindow(previewWindowNow()), 30_000);
		return () => clearInterval(tick);
	}, [enabled]);
	const link = useQuery(
		api.templates.interactivePreviewLink,
		enabled ? { templateId, window: previewWindow } : 'skip'
	);

	// What the frame on the current link said; a new link starts over.
	const url = link !== undefined && 'url' in link ? link.url : null;
	const [heard, setHeard] = useState<{ url: string; status: RuntimeStatus | 'silent' } | null>(
		null
	);
	useEffect(() => {
		if (url === null) return;
		const timer = setTimeout(
			() => setHeard((now) => (now?.url === url ? now : { url, status: 'silent' })),
			previewStartTimeout
		);
		return () => clearTimeout(timer);
	}, [url]);
	const onStatus = (status: RuntimeStatus) => {
		if (url !== null) setHeard({ url, status });
	};

	let state: InteractivePreviewState;
	if (problem !== null) state = { kind: 'refused', problem };
	else if (link === undefined) state = { kind: 'unavailable', reason: 'preparing' };
	else if ('url' in link)
		state = {
			kind: 'frame',
			url: link.url,
			status: heard?.url === link.url ? heard.status : 'starting'
		};
	else if (link.reason === 'withdrawn') state = { kind: 'withdrawn', component: link.component };
	else state = { kind: 'unavailable', reason: link.reason === 'none' ? 'preparing' : link.reason };
	return { state, onStatus };
}
