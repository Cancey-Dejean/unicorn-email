// The postMessage bridge between an interactive promotion's frame and the app (ADR-004, "The
// bridge"; threat model T6). One schema, used on both sides: the runtime in the frame checks what
// it sends and receives, and the app checks every message the frame sends. Anything that doesn't
// match exactly is dropped, with no reply.
//
// Pure functions with no DOM, so they run in the runtime bundle, the app and the unit tests.

/** The tallest a frame may ask to be, in CSS pixels. The app clamps to this as well. */
export const maxFrameHeight = 10_000;
/** The longest URL a frame may ask the app to open. */
export const maxNavigateUrlLength = 2_000;
/** Engagement event names, as the registry allows them (`registryProblems`). */
export const engagementEventName = /^[a-z][a-z0-9-]{0,39}$/;

/** What the frame may send: exactly three types. */
export type FrameMessage =
	| { type: 'height'; height: number }
	| { type: 'navigate'; url: string }
	| { type: 'engagement'; event: string };

/** The most components a manifest may hold (`maxManifestComponents`), so the most slots. */
export const maxPreviewSlots = 20;

/**
 * What a studio preview may also send (issue 77): the slot the designer clicked, and what the
 * runtime did. Only a preview document sends them, and only the studio's host accepts them; every
 * reader view drops them as it drops any unknown message. No free text.
 */
export type PreviewMessage =
	| { type: 'select'; slot: number }
	| { type: 'status'; state: 'mounted'; mounted: number; failed: number }
	| { type: 'status'; state: 'refused' };

/** What the app sends the frame: only what is the same for every reader. */
export type AppMessage = {
	type: 'environment';
	theme: 'light' | 'dark';
	reducedMotion: boolean;
	width: number;
};

/** Marks every bridge message, so the app can tell them from other messages without trusting them. */
export const bridgeKey = 'unicorn';

function plainWithKeys(data: unknown, keys: readonly string[]): data is Record<string, unknown> {
	if (typeof data !== 'object' || data === null || Array.isArray(data)) return false;
	const proto = Object.getPrototypeOf(data);
	// A structured clone from another realm has that realm's Object.prototype, which has no
	// prototype of its own; anything else (a Date, a Map, a class) isn't plain data.
	if (proto !== null && Object.getPrototypeOf(proto) !== null) return false;
	const own = Object.keys(data).sort();
	return own.length === keys.length && own.every((key, i) => key === keys[i]);
}

/** An absolute `https:` URL with a host and no credentials, as the frame may ask to open. */
export function isNavigableUrl(value: unknown): value is string {
	if (typeof value !== 'string' || value.length > maxNavigateUrlLength) return false;
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		return false;
	}
	return (
		url.protocol === 'https:' && url.hostname !== '' && url.username === '' && url.password === ''
	);
}

/** The frame's message if it is exactly one of the three types, or null. */
export function parseFrameMessage(data: unknown): FrameMessage | null {
	if (plainWithKeys(data, [bridgeKey, 'height', 'type'].sort()) && data.type === 'height') {
		const { height } = data;
		return data[bridgeKey] === 1 &&
			typeof height === 'number' &&
			Number.isInteger(height) &&
			height >= 0 &&
			height <= maxFrameHeight
			? { type: 'height', height }
			: null;
	}
	if (plainWithKeys(data, [bridgeKey, 'type', 'url'].sort()) && data.type === 'navigate') {
		return data[bridgeKey] === 1 && isNavigableUrl(data.url)
			? { type: 'navigate', url: data.url }
			: null;
	}
	if (plainWithKeys(data, [bridgeKey, 'event', 'type'].sort()) && data.type === 'engagement') {
		const { event } = data;
		return data[bridgeKey] === 1 && typeof event === 'string' && engagementEventName.test(event)
			? { type: 'engagement', event }
			: null;
	}
	return null;
}

const count = (value: unknown, max: number): value is number =>
	typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;

/** A studio preview's message if it is exactly one of the two preview types, or null. */
export function parsePreviewMessage(data: unknown): PreviewMessage | null {
	if (plainWithKeys(data, [bridgeKey, 'slot', 'type'].sort()) && data.type === 'select') {
		return data[bridgeKey] === 1 && count(data.slot, maxPreviewSlots - 1)
			? { type: 'select', slot: data.slot }
			: null;
	}
	if (
		plainWithKeys(data, [bridgeKey, 'failed', 'mounted', 'state', 'type'].sort()) &&
		data.type === 'status'
	) {
		const { mounted, failed } = data;
		return data[bridgeKey] === 1 &&
			data.state === 'mounted' &&
			count(mounted, maxPreviewSlots) &&
			count(failed, maxPreviewSlots)
			? { type: 'status', state: 'mounted', mounted, failed }
			: null;
	}
	if (plainWithKeys(data, [bridgeKey, 'state', 'type'].sort()) && data.type === 'status') {
		return data[bridgeKey] === 1 && data.state === 'refused'
			? { type: 'status', state: 'refused' }
			: null;
	}
	return null;
}

/** The app's message if it is exactly the environment, or null. */
export function parseAppMessage(data: unknown): AppMessage | null {
	if (!plainWithKeys(data, [bridgeKey, 'reducedMotion', 'theme', 'type', 'width'].sort()))
		return null;
	const { type, theme, reducedMotion, width } = data;
	if (data[bridgeKey] !== 1 || type !== 'environment') return null;
	if (theme !== 'light' && theme !== 'dark') return null;
	if (typeof reducedMotion !== 'boolean') return null;
	if (typeof width !== 'number' || !Number.isInteger(width) || width < 0 || width > 10_000)
		return null;
	return { type, theme, reducedMotion, width };
}

/** A message as it is posted: the type's fields plus the bridge's mark. */
export function wire<T extends FrameMessage | PreviewMessage | AppMessage>(
	message: T
): T & { [bridgeKey]: 1 } {
	return { ...message, [bridgeKey]: 1 };
}

/**
 * A limit of `limit` events per `windowMs`, for each kind of message the app accepts. Returns
 * whether this one may go ahead; one that may not is dropped.
 */
export function rateLimiter(limit: number, windowMs: number) {
	const times: number[] = [];
	return (now: number) => {
		while (times.length > 0 && times[0] <= now - windowMs) times.shift();
		if (times.length >= limit) return false;
		times.push(now);
		return true;
	};
}
