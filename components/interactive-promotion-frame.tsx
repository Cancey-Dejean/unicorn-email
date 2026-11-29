'use client';

// Shows an interactive promotion (ADR-004, "The frame"): loaded from the third origin on a signed
// link, under `allow-scripts allow-popups allow-popups-to-escape-sandbox` and never
// `allow-same-origin`, so the registry's components run with an opaque origin on a site that gets
// none of the app's cookies. Never `srcdoc`: a `srcdoc` frame shares the app's origin when the
// sandbox fails.
//
// The frame and the app talk only through the bridge (`lib/interactive/app-host.ts`): the frame
// may report its height, ask to open a link the reader chose, and report an engagement event.
// The app sends it only the theme, reduced motion and its width.
//
// It draws no UI of its own: callers decide when to show it, and show the static fallback in
// `PromotionFrame` when there is no interactive link (issue 76).
import { useTheme } from 'next-themes';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { connectAppHost, minFrameHeight, type AppHost } from '@/lib/interactive/app-host';
import { interactiveFrameSandbox } from '@/lib/interactive/sandbox';
import { cn } from '@/lib/utils';

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onChange: () => void) {
	const mql = window.matchMedia(reducedMotionQuery);
	mql.addEventListener('change', onChange);
	return () => mql.removeEventListener('change', onChange);
}

type InteractivePromotionFrameProps = {
	/** A signed link to the frames server, for this promotion's interactive artifact. */
	src: string;
	/** Accessible name, e.g. "Promotion from Alder & Oak: The Autumn Table". */
	title: string;
	/** Called once per event name the promotion reports, to record it on the server. */
	onEngagement?: (event: string) => void;
	/** The frame navigated itself away from the promotion; show the static fallback instead. */
	onLeft?: () => void;
	className?: string;
};

export function InteractivePromotionFrame({
	src,
	title,
	onEngagement,
	onLeft,
	className
}: InteractivePromotionFrameProps) {
	const iframe = useRef<HTMLIFrameElement>(null);
	const host = useRef<AppHost | null>(null);
	const [height, setHeight] = useState(minFrameHeight);
	const [width, setWidth] = useState(0);
	const [left, setLeft] = useState(false);
	const { resolvedTheme } = useTheme();
	const theme = resolvedTheme === 'dark' ? 'dark' : 'light';
	const reducedMotion = useSyncExternalStore(
		subscribeReducedMotion,
		() => window.matchMedia(reducedMotionQuery).matches,
		() => false
	);

	// The latest callbacks, so a new function from the parent doesn't reconnect the bridge.
	const callbacks = useRef({ onEngagement, onLeft });
	useEffect(() => {
		callbacks.current = { onEngagement, onLeft };
	});

	useEffect(() => {
		const element = iframe.current;
		if (element === null) return;
		const connected = connectAppHost({
			window,
			iframe: element,
			onHeight: setHeight,
			onEngagement: (event) => callbacks.current.onEngagement?.(event),
			onLeft: () => {
				setLeft(true);
				callbacks.current.onLeft?.();
			}
		});
		host.current = connected;
		const resize = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
		resize.observe(element);
		return () => {
			resize.disconnect();
			connected.disconnect();
			host.current = null;
		};
	}, [src]);

	const environment = { theme, reducedMotion, width } as const;
	// Only when it changes: a height change re-renders, and resending then could loop.
	useEffect(() => {
		host.current?.sendEnvironment({ theme, reducedMotion, width });
	}, [theme, reducedMotion, width]);

	if (left) return null;
	return (
		<iframe
			ref={iframe}
			title={title}
			src={src}
			sandbox={interactiveFrameSandbox}
			referrerPolicy="no-referrer"
			loading="lazy"
			data-slot="interactive-promotion-frame"
			onLoad={() => host.current?.sendEnvironment(environment)}
			style={{ height }}
			className={cn('block w-full border-0 bg-white', className)}
		/>
	);
}
