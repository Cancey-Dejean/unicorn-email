// The app's side of the bridge (ADR-004, "The bridge"; threat model T6). Framework-free, so the
// React frame and the browser tests use exactly the same code.
//
// A sandboxed frame without `allow-same-origin` reports its origin as "null", so a message is
// identified by `event.source`: it must be the `contentWindow` of the one frame this host was made
// for. Anything else, and anything that isn't exactly one of the three types, is dropped with no
// reply. Each type is rate-limited, and what is accepted is still bounded here.
import {
	maxFrameHeight,
	parseFrameMessage,
	parsePreviewMessage,
	rateLimiter,
	wire,
	type AppMessage,
	type PreviewMessage
} from './bridge';

/** The shortest the frame is drawn, whatever it asks for. */
export const minFrameHeight = 80;

export type AppHostOptions = {
	window: Window;
	iframe: HTMLIFrameElement;
	/** The frame's height, clamped to `minFrameHeight`…`maxFrameHeight`. */
	onHeight: (height: number) => void;
	/** The first time each event name arrives from this frame. The server counts it once more. */
	onEngagement: (event: string) => void;
	/** Opens a URL the reader chose. Defaults to a new tab with `noopener` and `noreferrer`. */
	onNavigate?: (url: string) => void;
	/**
	 * The frame loaded a second document: something in it navigated the frame itself. The host
	 * stops listening, and the frame should be removed (threat model T5 and T6).
	 */
	onLeft: () => void;
	/**
	 * Only the studio passes this (issue 77): it accepts a preview's two extra messages from this
	 * frame, the slot clicked and what the runtime did. Without it, as in every reader view, they
	 * are dropped like any unknown message.
	 */
	preview?: {
		onSelect: (slot: number) => void;
		onStatus: (status: Extract<PreviewMessage, { type: 'status' }>) => void;
	};
	now?: () => number;
};

export type AppHost = {
	/** Sends the frame the environment, the same for every reader. */
	sendEnvironment: (environment: Omit<AppMessage, 'type'>) => void;
	disconnect: () => void;
};

export function connectAppHost({
	window,
	iframe,
	onHeight,
	onEngagement,
	onNavigate = (url) => {
		window.open(url, '_blank', 'noopener,noreferrer');
	},
	onLeft,
	preview,
	now = () => Date.now()
}: AppHostOptions): AppHost {
	const allow = {
		height: rateLimiter(30, 1_000),
		navigate: rateLimiter(1, 1_000),
		engagement: rateLimiter(10, 1_000),
		select: rateLimiter(10, 1_000),
		status: rateLimiter(2, 1_000)
	};
	const reported = new Set<string>();

	const listener = (event: MessageEvent) => {
		const frame = iframe.contentWindow;
		if (frame === null || event.source !== frame) return;
		const message =
			parseFrameMessage(event.data) ?? (preview ? parsePreviewMessage(event.data) : null);
		if (message === null || !allow[message.type](now())) return;
		switch (message.type) {
			case 'height':
				onHeight(Math.min(maxFrameHeight, Math.max(minFrameHeight, message.height)));
				return;
			case 'navigate': {
				// Only straight after the reader did something, so a promotion can't open tabs alone.
				const activation = (window.navigator as { userActivation?: { isActive: boolean } })
					.userActivation;
				if (activation !== undefined && !activation.isActive) return;
				onNavigate(message.url);
				return;
			}
			case 'engagement':
				if (reported.has(message.event)) return;
				reported.add(message.event);
				onEngagement(message.event);
				return;
			case 'select':
				preview?.onSelect(message.slot);
				return;
			case 'status':
				preview?.onStatus(message);
				return;
		}
	};
	window.addEventListener('message', listener);

	// A frame navigated away from the promotion keeps the same `contentWindow`, so the source
	// check alone would accept messages from whatever it loaded. The first load is the promotion;
	// any after that means it left, and nothing from it is accepted again.
	let loads = 0;
	let left = false;
	const loaded = () => {
		loads++;
		if (loads > 1 && !left) {
			left = true;
			disconnect();
			onLeft();
		}
	};
	iframe.addEventListener('load', loaded);
	const disconnect = () => {
		window.removeEventListener('message', listener);
		iframe.removeEventListener('load', loaded);
	};

	return {
		sendEnvironment: (environment) => {
			// The frame's origin is opaque, so `*` is the only target origin that reaches it. What
			// is sent is the same for every reader.
			if (left) return;
			iframe.contentWindow?.postMessage(wire({ type: 'environment', ...environment }), '*');
		},
		disconnect
	};
}
