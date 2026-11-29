// What the runtime takes away before any component mounts (threat model T5). CSP covers every
// request a document can make except WebRTC: a peer connection reaches STUN and TURN servers over
// UDP, outside `connect-src`, and tells them the reader's IP address. No component needs it, so
// the constructors are removed from the frame's window. A frame the component creates can't hand
// them back: its origin is opaque too, and so cross-origin to this one.

/** Removes every `RTC…` and `webkitRTC…` global. Returns the names it removed. */
export function lockDown(window: Window): string[] {
	const removed: string[] = [];
	for (const name of Object.getOwnPropertyNames(window)) {
		if (
			/^(?:webkit)?RTC/.test(name) &&
			delete (window as unknown as Record<string, unknown>)[name]
		) {
			removed.push(name);
		}
	}
	return removed;
}
