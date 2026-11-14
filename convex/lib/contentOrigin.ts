// Response headers for the content origin (issue 61, ADR-002). The document also carries its CSP
// in a `<meta>` tag for the `srcdoc` fallback; here it is a real header, with the two directives a
// `<meta>` tag can't carry: `frame-ancestors` and `sandbox`.
import { promotionContentSecurityPolicy, promotionFrameSandbox } from './promotionDocument';

/**
 * The origins allowed to frame promotions, from `CONTENT_FRAME_ANCESTORS` (space or comma
 * separated, e.g. `https://unicornemail.com http://localhost:3000`). Anything that isn't a bare
 * `http(s)://host[:port]` origin is dropped, so a typo can't widen the list; with none left,
 * nothing may frame them.
 */
export function frameAncestorsDirective(setting: string) {
	const origins = setting
		.split(/[\s,]+/)
		.filter(Boolean)
		.filter((origin) => {
			if (!/^https?:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(origin)) return false;
			try {
				return new URL(origin).origin === origin;
			} catch {
				return false;
			}
		});
	return `frame-ancestors ${origins.length ? origins.join(' ') : "'none'"}`;
}

export function contentResponseHeaders({
	assetOrigin,
	frameAncestors,
	expires,
	now
}: {
	assetOrigin: string;
	frameAncestors: string;
	expires: number;
	now: number;
}): Record<string, string> {
	return {
		'Content-Type': 'text/html; charset=utf-8',
		'Content-Security-Policy': [
			promotionContentSecurityPolicy(assetOrigin),
			frameAncestorsDirective(frameAncestors),
			// The same sandbox as the frame, so the document stays scriptless and on an opaque
			// origin even when its link is opened on its own, outside any frame.
			`sandbox ${promotionFrameSandbox}`
		].join('; '),
		// Only this reader's browser may keep it, and only until the link expires. A takedown
		// reaches the app at once: its queries stop handing out the link and remove the frame.
		'Cache-Control': `private, max-age=${Math.max(0, Math.floor((expires - now) / 1000))}`,
		'Referrer-Policy': 'no-referrer',
		'X-Content-Type-Options': 'nosniff'
	};
}
