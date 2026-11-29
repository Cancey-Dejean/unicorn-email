// The frames server on the third origin (ADR-004, issue 75). It serves one thing:
//
//   GET /p/<artifact ID>?p=<promotion ID>&e=<expires>&s=<signature>
//
// It passes the reader's signed link to the Convex site's `/interactive/` route, which checks it
// and returns the promotion's sanitized content, then builds the document around it with the
// runtime bundle. It holds no secret and sets or reads no cookie.
import { buildInteractiveDocument, interactiveResponseHeaders } from './document';

export type FramesConfig = {
	/** The Convex site, e.g. `https://quick-guanaco-269.convex.site`. Also serves the images. */
	convexSite: string;
	/** The app origins allowed to frame promotions, space separated. */
	frameAncestors: string;
	/** The runtime bundle, exactly as built and recorded. */
	runtime: string;
	/** Its CSP source, `'sha256-…'`. */
	scriptHash: string;
};

export const framePathPrefix = '/p/';

const convexId = /^[a-z0-9]{10,64}$/;

function text(body: string, status: number, headers: Record<string, string> = {}) {
	return new Response(body, {
		status,
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
			'Cache-Control': 'no-store',
			'X-Content-Type-Options': 'nosniff',
			...headers
		}
	});
}

export async function handleFrameRequest(
	request: Request,
	config: FramesConfig,
	fetchContent: typeof fetch = fetch,
	now = Date.now()
): Promise<Response> {
	if (request.method !== 'GET' && request.method !== 'HEAD') {
		return text('Method not allowed', 405, { Allow: 'GET, HEAD' });
	}
	const url = new URL(request.url);
	const artifactId = url.pathname.startsWith(framePathPrefix)
		? url.pathname.slice(framePathPrefix.length)
		: '';
	const promotionId = url.searchParams.get('p') ?? '';
	const expires = url.searchParams.get('e') ?? '';
	const signature = url.searchParams.get('s') ?? '';
	// Checked here only so nothing odd reaches the Convex URL; Convex checks the signature.
	if (!convexId.test(artifactId)) return text('Not found', 404);
	if (
		!convexId.test(promotionId) ||
		!/^\d{1,16}$/.test(expires) ||
		!/^[0-9a-f]{64}$/.test(signature)
	) {
		return text('This link has expired or is not valid', 403);
	}

	const upstream = new URL(`/interactive/${artifactId}`, config.convexSite);
	upstream.search = new URLSearchParams({ p: promotionId, e: expires, s: signature }).toString();
	let response: Response;
	try {
		response = await fetchContent(upstream, {
			redirect: 'error',
			signal: AbortSignal.timeout(5000)
		});
	} catch {
		return text('Could not load the promotion', 502);
	}
	if (response.status === 403) return text('This link has expired or is not valid', 403);
	if (response.status === 404) return text('Not found', 404);
	if (response.status === 410) return text('This promotion is no longer available', 410);
	if (!response.ok) return text('Could not load the promotion', 502);

	const content: unknown = await response.json().catch(() => null);
	if (
		typeof content !== 'object' ||
		content === null ||
		typeof (content as { html?: unknown }).html !== 'string' ||
		typeof (content as { css?: unknown }).css !== 'string' ||
		!Array.isArray((content as { manifest?: unknown }).manifest)
	) {
		return text('Could not load the promotion', 502);
	}
	// The manifest was checked when it was stored; the runtime checks it again before mounting.
	const { html, css, manifest } = content as { html: string; css: string; manifest: unknown[] };
	const body = buildInteractiveDocument({ html, css, manifest }, config.runtime);
	return new Response(request.method === 'HEAD' ? null : body, {
		headers: interactiveResponseHeaders({
			assetOrigin: config.convexSite,
			frameAncestors: config.frameAncestors,
			scriptHash: config.scriptHash,
			expires: Number(expires),
			now
		})
	});
}
