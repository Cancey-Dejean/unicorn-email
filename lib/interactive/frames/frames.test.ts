import { createHash } from 'node:crypto';
import { describe, expect, test, vi } from 'vite-plus/test';
import {
	assertInlineable,
	buildInteractiveDocument,
	interactiveContentSecurityPolicy,
	interactiveFrameSandbox
} from './document';
import {
	framePathPrefix as linkedPrefix,
	previewFramePathPrefix as linkedPreviewPrefix
} from '@/convex/lib/interactiveLinks';
import {
	framePathPrefix,
	handleFrameRequest,
	previewFramePathPrefix,
	type FramesConfig
} from './handler';

const runtime = '(function(){document.documentElement.dataset.unicornRuntime=`started`})();';
const scriptHash = `'sha256-${createHash('sha256').update(runtime).digest('base64')}'`;
const config: FramesConfig = {
	convexSite: 'https://test-site.convex.site',
	frameAncestors: 'https://unicornemail.com',
	runtime,
	scriptHash
};
const now = Date.UTC(2026, 10, 29, 12, 30);
const ids = { artifact: 'k57abcdefghij0123456789', promotion: 'j97abcdefghij0123456789' };
const signature = 'a'.repeat(64);
const frameUrl = (
	query: Record<string, string> = { p: ids.promotion, e: String(now + 3_600_000), s: signature },
	artifact = ids.artifact
) => `https://unicorn-email-frames.vercel.app/p/${artifact}?${new URLSearchParams(query)}`;

function upstream(response: Response) {
	return vi.fn<typeof fetch>(async () => response);
}

describe('the interactive frame', () => {
	test('the sandbox is exactly scripts and popups, never same-origin', () => {
		expect(interactiveFrameSandbox).toBe(
			'allow-scripts allow-popups allow-popups-to-escape-sandbox'
		);
	});

	test('the CSP allows only the runtime, no connections, and only the app may frame it', () => {
		expect(
			interactiveContentSecurityPolicy({
				assetOrigin: config.convexSite,
				frameAncestors: 'https://unicornemail.com nonsense',
				scriptHash
			})
		).toBe(
			[
				"default-src 'none'",
				`script-src ${scriptHash}`,
				"style-src 'unsafe-inline'",
				'img-src https://test-site.convex.site/assets/ data:',
				'font-src data:',
				"connect-src 'none'",
				"form-action 'none'",
				"base-uri 'none'",
				'frame-ancestors https://unicornemail.com',
				'sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox'
			].join('; ')
		);
	});

	test('the runtime is inlined byte for byte, so its hash is the recorded one', () => {
		const document = buildInteractiveDocument(
			{ html: '<h1>Hi</h1>', css: 'h1{margin:0}', manifest: [] },
			runtime
		);
		const inline = document.match(/<script>([\s\S]*)<\/script>/)![1];
		expect(inline).toBe(runtime);
		// The runtime, and the manifest, which is data and never runs.
		expect(document.match(/<script/g)).toHaveLength(2);
	});

	test('the manifest is first in <head>, and no string in it can end its element', () => {
		const manifest = [
			{
				name: 'sample',
				version: '1.0.0',
				props: { label: '</script><script>alert(1)</script><!--' }
			}
		];
		const document = buildInteractiveDocument({ html: '<h1>Hi</h1>', css: '', manifest }, runtime);
		const head = document.slice(document.indexOf('<head>'), document.indexOf('</head>'));
		const block = head.match(/<script type="application\/json">([\s\S]*?)<\/script>/)!;
		expect(block[1]).not.toContain('<');
		expect(JSON.parse(block[1])).toEqual(manifest);
		expect(head.indexOf(block[0])).toBeLessThan(head.indexOf('<style>'));
	});

	test('CSS can’t close its <style>, and a runtime that could close its <script> is refused', () => {
		const document = buildInteractiveDocument(
			{ html: '', css: 'a{}</style><script>x</script>', manifest: [] },
			runtime
		);
		expect(document).not.toContain('</style><script>');
		expect(() => assertInlineable('x="</script><script>evil()"')).toThrow();
		expect(() => assertInlineable('x="<!--"')).toThrow();
	});
});

describe('the frames server', () => {
	test('it passes the link to Convex and serves the document with the headers', async () => {
		const fetchContent = upstream(
			Response.json({ html: '<h1>Oak table</h1>', css: 'h1{margin:0}', manifest: [] })
		);
		const response = await handleFrameRequest(new Request(frameUrl()), config, fetchContent, now);
		expect(response.status).toBe(200);
		const [called, init] = fetchContent.mock.calls[0];
		expect((called as URL).href).toBe(
			`https://test-site.convex.site/interactive/${ids.artifact}?p=${ids.promotion}&e=${now + 3_600_000}&s=${signature}`
		);
		expect(init?.redirect).toBe('error');
		const body = await response.text();
		expect(body).toContain('<h1>Oak table</h1>');
		expect(body).toContain(`<script>${runtime}</script>`);
		expect(response.headers.get('Content-Security-Policy')).toContain(`script-src ${scriptHash}`);
		expect(response.headers.get('Cache-Control')).toBe('private, max-age=3600');
		expect(response.headers.get('Referrer-Policy')).toBe('no-referrer');
		expect(response.headers.get('Set-Cookie')).toBeNull();
	});

	test.each([
		[403, 403],
		[404, 404],
		[410, 410],
		[500, 502]
	])('Convex answering %i is answered %i, never cached', async (status, expected) => {
		const response = await handleFrameRequest(
			new Request(frameUrl()),
			config,
			upstream(new Response('no', { status })),
			now
		);
		expect(response.status).toBe(expected);
		expect(response.headers.get('Cache-Control')).toBe('no-store');
	});

	test('content that isn’t the expected JSON is refused', async () => {
		for (const body of [
			'not json',
			JSON.stringify({ html: 1, css: '', manifest: [] }),
			JSON.stringify({ html: '', css: '' }),
			JSON.stringify({ html: '', css: '', manifest: {} }),
			'null'
		]) {
			const response = await handleFrameRequest(
				new Request(frameUrl()),
				config,
				upstream(new Response(body, { status: 200 })),
				now
			);
			expect(response.status).toBe(502);
		}
	});

	test('Convex being unreachable is a 502', async () => {
		const fetchContent = vi.fn<typeof fetch>(async () => {
			throw new TypeError('fetch failed');
		});
		expect(
			(await handleFrameRequest(new Request(frameUrl()), config, fetchContent, now)).status
		).toBe(502);
	});

	test('odd paths and parameters never reach Convex', async () => {
		const fetchContent = upstream(Response.json({ html: '', css: '' }));
		const requests = [
			new Request('https://unicorn-email-frames.vercel.app/'),
			new Request(frameUrl(undefined, '..%2Fcontent%2Fx')),
			new Request(frameUrl(undefined, 'ABC')),
			new Request(frameUrl({ p: ids.promotion, e: 'soon', s: signature })),
			new Request(frameUrl({ p: '../x', e: '1', s: signature })),
			new Request(frameUrl({ p: ids.promotion, e: '1', s: 'zz' })),
			new Request(frameUrl(), { method: 'POST' })
		];
		const statuses = [];
		for (const request of requests) {
			statuses.push((await handleFrameRequest(request, config, fetchContent, now)).status);
		}
		expect(statuses).toEqual([404, 404, 404, 403, 403, 403, 405]);
		expect(fetchContent).not.toHaveBeenCalled();
	});

	test('HEAD gets the headers without the body', async () => {
		const response = await handleFrameRequest(
			new Request(frameUrl(), { method: 'HEAD' }),
			config,
			upstream(Response.json({ html: '<p>x</p>', css: '', manifest: [] })),
			now
		);
		expect(response.status).toBe(200);
		expect(await response.text()).toBe('');
	});
});

test('serves the paths the app’s interactive and preview links use', () => {
	expect(framePathPrefix).toBe(linkedPrefix);
	expect(previewFramePathPrefix).toBe(linkedPreviewPrefix);
});

describe('studio previews (issue 77)', () => {
	const template = 'k17abcdefghij0123456789';
	const version = 'b'.repeat(64);
	const previewUrl = (
		query: Record<string, string> = { v: version, e: String(now + 600_000), s: signature },
		id = template
	) => `https://unicorn-email-frames.vercel.app/preview/${id}?${new URLSearchParams(query)}`;
	const inFrame = (url = previewUrl(), method = 'GET') =>
		new Request(url, { method, headers: { 'Sec-Fetch-Dest': 'iframe' } });
	const content = () => upstream(Response.json({ html: '<h1>Draft</h1>', css: '', manifest: [] }));

	test('passes the link to the preview route and serves a marked, uncached document', async () => {
		const fetchContent = content();
		const response = await handleFrameRequest(inFrame(), config, fetchContent, now);
		expect(response.status).toBe(200);
		expect((fetchContent.mock.calls[0][0] as URL).href).toBe(
			`https://test-site.convex.site/interactive/preview/${template}?v=${version}&e=${now + 600_000}&s=${signature}`
		);
		const body = await response.text();
		expect(body).toMatch(/<head>\n<meta name="unicorn-preview">\n<meta charset="utf-8">/);
		expect(response.headers.get('Cache-Control')).toBe('no-store');
		// The same CSP and sandbox as a reader's document.
		expect(response.headers.get('Content-Security-Policy')).toBe(
			interactiveContentSecurityPolicy({
				assetOrigin: config.convexSite,
				frameAncestors: config.frameAncestors,
				scriptHash
			})
		);
	});

	test('is served only into a frame', async () => {
		const fetchContent = content();
		for (const dest of [undefined, 'document', 'empty', 'script']) {
			const request = new Request(
				previewUrl(),
				dest === undefined ? {} : { headers: { 'Sec-Fetch-Dest': dest } }
			);
			expect((await handleFrameRequest(request, config, fetchContent, now)).status).toBe(403);
		}
		expect(fetchContent).not.toHaveBeenCalled();
	});

	test('a reader’s document is never marked', async () => {
		const response = await handleFrameRequest(new Request(frameUrl()), config, content(), now);
		expect(await response.text()).not.toContain('unicorn-preview');
	});

	test('odd parameters never reach Convex', async () => {
		const fetchContent = content();
		const statuses = [];
		for (const url of [
			previewUrl(undefined, '..%2Fx'),
			previewUrl({ v: 'nothex', e: '1', s: signature }),
			previewUrl({ p: ids.promotion, e: '1', s: signature }),
			previewUrl({ v: version, e: 'soon', s: signature }),
			previewUrl({ v: version, e: '1', s: 'zz' })
		]) {
			statuses.push((await handleFrameRequest(inFrame(url), config, fetchContent, now)).status);
		}
		expect(statuses).toEqual([404, 403, 403, 403, 403]);
		expect(fetchContent).not.toHaveBeenCalled();
	});
});
