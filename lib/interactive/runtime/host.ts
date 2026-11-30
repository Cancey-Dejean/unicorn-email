// The frame's side of the bridge (ADR-004, "The bridge"; threat model T6). It sends the app only
// the three message types, each checked against the shared schema before it goes, and accepts
// only the environment, only from the window that framed it.
import {
	isNavigableUrl,
	parseAppMessage,
	parseFrameMessage,
	parsePreviewMessage,
	wire,
	type AppMessage,
	type FrameMessage,
	type PreviewMessage
} from '../bridge';

export type Environment = Omit<AppMessage, 'type'>;

/** What the runtime and its components may ask of the app. */
export type FrameHost = {
	engagement: (event: string) => void;
	navigate: (url: string) => void;
	environment: () => Environment;
	onEnvironment: (listener: (environment: Environment) => void) => void;
	/**
	 * Sends one of a studio preview's two messages (issue 77). Dropped unless this host was
	 * connected for a preview document.
	 */
	preview: (message: PreviewMessage) => void;
};

/**
 * Connects the frame to its parent. Messages go to `parent` with the target origin `*`: the
 * frame's own origin is opaque and it can't know which of the app's origins framed it, and what
 * it sends (a height, a URL the reader chose, an event name) is the same for every reader.
 * `frame-ancestors` is what keeps other sites from framing it.
 */
export function connectFrameHost(
	window: Window,
	{ preview = false }: { preview?: boolean } = {}
): FrameHost {
	const parent = window.parent;
	const send = (message: FrameMessage | PreviewMessage) => {
		const posted = wire(message);
		// Never sends what the app would drop, so a bug here shows in the tests, not in silence.
		const valid =
			parseFrameMessage(posted) !== null || (preview && parsePreviewMessage(posted) !== null);
		if (parent !== window && valid) parent.postMessage(posted, '*');
	};
	let environment: Environment = {
		theme: window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
		reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
		width: window.innerWidth
	};
	const listeners: ((environment: Environment) => void)[] = [];
	window.addEventListener('message', (event) => {
		if (event.source !== parent || parent === window) return;
		const message = parseAppMessage(event.data);
		if (message === null) return;
		const { type: _, ...next } = message;
		environment = next;
		const root = window.document.documentElement;
		root.dataset.unicornTheme = next.theme;
		root.dataset.unicornMotion = next.reducedMotion ? 'reduced' : 'full';
		for (const listener of listeners) {
			try {
				listener(environment);
			} catch {
				// One component's listener failing doesn't stop the others hearing.
			}
		}
	});

	// The document's height, sent whenever it changes, at most once a frame.
	let sent = -1;
	let scheduled = false;
	const measure = () => {
		scheduled = false;
		const height = Math.min(
			Math.ceil(window.document.documentElement.getBoundingClientRect().height),
			10_000
		);
		if (height !== sent) {
			sent = height;
			send({ type: 'height', height });
		}
	};
	new ResizeObserver(() => {
		if (!scheduled) {
			scheduled = true;
			window.requestAnimationFrame(measure);
		}
	}).observe(window.document.documentElement);

	return {
		engagement: (event) => send({ type: 'engagement', event }),
		navigate: (url) => {
			if (isNavigableUrl(url)) send({ type: 'navigate', url });
		},
		environment: () => environment,
		onEnvironment: (listener) => {
			listeners.push(listener);
		},
		preview: (message) => {
			if (preview) send(message);
		}
	};
}
