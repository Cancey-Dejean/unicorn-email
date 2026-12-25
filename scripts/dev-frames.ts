// The frames server for development (ADR-004): the same handler, runtime and headers as the
// deployed one, on localhost, reading from the development Convex deployment. Started with
// `vp run dev:frames`, which builds the runtime first. The deployment links to it once its
// `FRAMES_ORIGIN` is `http://localhost:41874`, which only works on this machine.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { bundleRecord, type BundleRecord } from '../lib/interactive/build-checks';
import { handleFrameRequest, type FramesConfig } from '../lib/interactive/frames/handler';

// Unusual on purpose: Vite projects take 5173 and up, so 5174 is often in use.
const port = 41874;
const convexSite = (process.env.NEXT_PUBLIC_CONVEX_URL ?? '').replace(
	/\.convex\.cloud\/?$/,
	'.convex.site'
);
if (!/^https:\/\/[a-z0-9-]+\.convex\.site$/.test(convexSite)) {
	throw new Error('Set NEXT_PUBLIC_CONVEX_URL in .env.local to the development deployment');
}

const runtime = await readFile('dist/interactive/runtime.js', 'utf8');
const recorded = JSON.parse(await readFile('lib/interactive/bundle.json', 'utf8')) as BundleRecord;
if (bundleRecord(runtime).sha256 !== recorded.sha256) {
	throw new Error('dist/interactive/runtime.js is not the recorded bundle');
}

const config: FramesConfig = {
	convexSite,
	frameAncestors:
		'http://localhost:3000 http://localhost:5173 http://localhost:41873 http://localhost:5180',
	runtime,
	scriptHash: recorded.csp
};

const server = createServer((req, res) => {
	void (async () => {
		const response = await handleFrameRequest(
			new Request(new URL(req.url ?? '/', 'https://frames.invalid'), {
				method: req.method ?? 'GET',
				headers: { 'Sec-Fetch-Dest': String(req.headers['sec-fetch-dest'] ?? '') }
			}),
			config
		);
		res.statusCode = response.status;
		response.headers.forEach((value, name) => res.setHeader(name, value));
		res.end(Buffer.from(await response.arrayBuffer()));
	})().catch(() => {
		res.statusCode = 500;
		res.end();
	});
});
server.listen(port, 'localhost', () =>
	console.log(`Frames server for ${convexSite} on http://localhost:${port}`)
);
