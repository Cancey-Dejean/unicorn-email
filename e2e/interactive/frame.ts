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
	{ runtime, scriptHash }: { runtime: string; scriptHash?: string }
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
				body: `<!doctype html><html><body><iframe title="promotion" sandbox="${interactiveFrameSandbox}" referrerpolicy="no-referrer" style="width:600px;height:400px" src="${framesOrigin}/p/${artifactId}?p=${promotionId}&e=${Date.now() + 3_600_000}&s=${'a'.repeat(64)}"></iframe></body></html>`
			});
		}
		if (url.origin === framesOrigin) {
			const response = await handleFrameRequest(new Request(url), config, async () =>
				Response.json({ css: '', ...content })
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
	await page.goto(`${appOrigin}/`);
	const frame = page.frame({ url: (url) => url.origin === framesOrigin });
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
