// The frames server's entry on Vercel (the `unicorn-email-frames` project), built by
// `scripts/build-frames.ts` into a Node function. It adapts Node's request and response to
// `handleFrameRequest`. The configuration is fixed at build time, from values that aren't secret.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleFrameRequest, type FramesConfig } from './handler';

declare const __FRAMES_CONFIG__: FramesConfig;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
	// The host is fixed so the URL can't be steered by a forged Host header; only the path and
	// query are used.
	const url = new URL(req.url ?? '/', 'https://frames.invalid');
	const response = await handleFrameRequest(
		new Request(url, {
			method: req.method ?? 'GET',
			// The one request header the handler reads: previews are served only into a frame.
			headers: { 'Sec-Fetch-Dest': String(req.headers['sec-fetch-dest'] ?? '') }
		}),
		__FRAMES_CONFIG__
	);
	res.statusCode = response.status;
	response.headers.forEach((value, name) => res.setHeader(name, value));
	res.end(Buffer.from(await response.arrayBuffer()));
}
