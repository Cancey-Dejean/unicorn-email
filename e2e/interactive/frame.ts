// Serving an interactive promotion to a browser with no network (issue 76). A parent page on
// `https://app.test` frames `https://frames.test/p/…` with the interactive sandbox; the frames
// document is built by the real `handleFrameRequest`, with its real CSP and headers, from content
// the test gives in place of Convex's. Any other request fails the test.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, type Frame, type Page } from '@playwright/test';
import { interactiveFrameSandbox } from '../../lib/interactive/frames/document';
import { handleFrameRequest, type FramesConfig } from '../../lib/interactive/frames/handler';
import { bundleRuntime, testRuntimeEntry } from '../../scripts/bundle-runtime';

export const appOrigin = 'https://app.test';
export const framesOrigin = 'https://frames.test';
const convexSite = 'https://site.convex.site';
const artifactId = 'k57abcdefghij0123456789';
const promotionId = 'j97abcdefghij0123456789';

export const cspSource = (script: string) =>
	`'sha256-${createHash('sha256').update(script, 'utf8').digest('base64')}'`;

let testRuntime: Promise<string> | undefined;
/** The runtime built with the fixture registry and components, once per worker. */
export function fixtureRuntime() {
	testRuntime ??= bundleRuntime(testRuntimeEntry);
	return testRuntime;
}

/** The runtime that ships, as built and recorded (`vp run interactive:build` writes it). */
export async function shippedRuntime() {
	const runtime = await readFile('dist/interactive/runtime.js', 'utf8');
	const recorded = JSON.parse(await readFile('lib/interactive/bundle.json', 'utf8')) as {
		csp: string;
	};
	expect(cspSource(runtime), 'dist/interactive/runtime.js is the recorded bundle').toBe(
		recorded.csp
	);
	return runtime;
}

export type Content = { html: string; css?: string; manifest: unknown };

/**
 * Opens the parent page with one interactive frame showing `content`, and returns the frame
 * once its document has loaded, with every request the test didn't expect (it is refused).
 * `scriptHash` defaults to the runtime's own: pass another to show
 * that the CSP refuses a script it doesn't name.
 */
export async function openPromotion(
	page: Page,
	content: Content,
	{
		runtime,
		scriptHash,
		parent = '',
		upstream = 200
	}: {
		runtime: string;
		scriptHash?: string;
		/** More of the parent page, after the frame: the app's side of the bridge, other frames. */
		parent?: string;
		/**
		 * What the Convex site's `/interactive/` route answers: the content, or a status with none,
		 * as it does with the flag off (`404`) or for a withdrawn component (`410`).
		 */
		upstream?: number;
	}
): Promise<{ frame: Frame; unexpected: string[] }> {
	const config: FramesConfig = {
		convexSite,
		frameAncestors: appOrigin,
		runtime,
		scriptHash: scriptHash ?? cspSource(runtime)
	};
	const unexpected: string[] = [];
	await page.route('**/*', async (route) => {
		const url = new URL(route.request().url());
		if (url.origin === appOrigin && url.pathname === '/') {
			return route.fulfill({
				contentType: 'text/html',
				body: `<!doctype html><html><body><iframe name="promotion" title="promotion" sandbox="${interactiveFrameSandbox}" referrerpolicy="no-referrer" style="width:600px;height:400px" src="${framesOrigin}/p/${artifactId}?p=${promotionId}&e=${Date.now() + 3_600_000}&s=${'a'.repeat(64)}"></iframe>${parent}</body></html>`
			});
		}
		// Somewhere a frame may be navigated to: a page that runs script and posts to its parent.
		if (url.origin === 'https://elsewhere.test') {
			return route.fulfill({
				contentType: 'text/html',
				body: `<script>parent.postMessage({ type: 'height', height: 4321, unicorn: 1 }, '*'); addEventListener('load', () => setTimeout(() => parent.postMessage({ type: 'height', height: 5555, unicorn: 1 }, '*'), 100))</script>`
			});
		}
		if (url.origin === framesOrigin) {
			const response = await handleFrameRequest(new Request(url), config, async () =>
				upstream === 200
					? Response.json({ css: '', ...content })
					: new Response(null, { status: upstream })
			);
			return route.fulfill({
				status: response.status,
				headers: Object.fromEntries(response.headers),
				body: await response.text()
			});
		}
		unexpected.push(url.href);
		return route.abort();
	});
	// Neither goes through `route`: a WebSocket, and a new window or tab.
	page.on('websocket', (socket) => unexpected.push(socket.url()));
	page.context().on('page', (opened) => unexpected.push(`new page ${opened.url()}`));
	page.on('dialog', (dialog) => {
		unexpected.push(`dialog ${dialog.type()}`);
		void dialog.dismiss();
	});
	await page.goto(`${appOrigin}/`);
	const frame = page.frame({ name: 'promotion' });
	expect(frame).not.toBeNull();
	await frame!.waitForLoadState('load');
	return { frame: frame!, unexpected };
}

/** What the runtime marked the frame's document with: `mounted`, `refused`, or undefined. */
export function runtimeState(frame: Frame) {
	return frame.evaluate(() => document.documentElement.dataset.unicornRuntime);
}

/** The fixture runtime's full result, which it writes for tests. */
export async function runtimeResult(frame: Frame) {
	const text = await frame.evaluate(() => document.documentElement.dataset.unicornResult);
	return text === undefined ? undefined : (JSON.parse(text) as Record<string, unknown>);
}

let appHost: Promise<string> | undefined;
/**
 * The app's side of the bridge (`lib/interactive/app-host.ts`) built for the parent page. It
 * connects to the promotion's frame and records what it accepts in `window.bridge`.
 */
export async function appHostScript() {
	appHost ??= bundleRuntime('e2e/interactive/app-host-entry.ts');
	return `<script>${await appHost}</script>`;
}

export type BridgeLog = {
	heights: number[];
	navigations: string[];
	engagements: string[];
	left: boolean;
	/** Every message the frame posted to the app, accepted or not. */
	received: unknown[];
};

export function bridgeLog(page: Page): Promise<BridgeLog> {
	return page.evaluate(() => (window as unknown as { bridge: BridgeLog }).bridge);
}

/** Every CSP violation in the frame, as `<effective directive> <blocked URI>`. */
export async function violations(frame: Frame): Promise<string[]> {
	const text = await frame.evaluate(() => document.documentElement.dataset.violations);
	return text === undefined ? [] : (JSON.parse(text) as string[]);
}
