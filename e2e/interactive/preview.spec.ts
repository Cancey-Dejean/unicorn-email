// Studio previews in real browsers (ADR-004, "Draft previews"; threat model T6 and T12; issue
// 77). The parent page runs the app's real `InteractivePromotionFrame` as the studio does, framing
// the frames server's preview path, which the real `handleFrameRequest` serves. In a preview the
// runtime tells the studio what it did and which component was clicked, and outlines the
// components; a reader's document does neither.
import { expect, test, type Frame, type Page } from '@playwright/test';
import { handleFrameRequest } from '../../lib/interactive/frames/handler';
import { bundleRuntime } from '../../scripts/bundle-runtime';
import {
	appHostScript,
	appOrigin,
	bridgeLog,
	cspSource,
	fixtureRuntime,
	framesOrigin,
	openPromotion,
	type Content
} from './frame';

const slot = '<unicorn-slot></unicorn-slot>';
const sample = (label: string) => ({ name: 'sample', version: '1.0.0', props: { label } });
const previewSrc = `${framesOrigin}/preview/k17abcdefghij0123456789?v=${'b'.repeat(64)}&e=${Date.now() + 600_000}&s=${'a'.repeat(64)}`;

let studio: Promise<string> | undefined;
const studioScript = () =>
	(studio ??= bundleRuntime('e2e/interactive/studio-preview-entry.tsx', { appAliases: true }));

type StudioLog = { selects: number[]; statuses: unknown[] };
const studioLog = (page: Page) =>
	page.evaluate(() => (window as unknown as { studioLog: StudioLog }).studioLog);

/** Opens the studio page with the preview of `content`; returns the frame and stray requests. */
async function openPreview(page: Page, content: Content, src = previewSrc) {
	const runtime = await fixtureRuntime();
	const unexpected: string[] = [];
	await page.route('**/*', async (route) => {
		const request = route.request();
		const url = new URL(request.url());
		if (url.origin === appOrigin && url.pathname === '/') {
			return route.fulfill({
				contentType: 'text/html; charset=utf-8',
				body: `<!doctype html><html><body><div id="app"></div><script>window.previewSrc = ${JSON.stringify(src)}</script><script>${await studioScript()}</script></body></html>`
			});
		}
		if (url.origin === framesOrigin) {
			// What the browser sends as `Sec-Fetch-Dest`: a frame's document, or a page's.
			const dest = request.frame().parentFrame() === null ? 'document' : 'iframe';
			const response = await handleFrameRequest(
				new Request(url, { headers: { 'Sec-Fetch-Dest': dest } }),
				{
					convexSite: 'https://site.convex.site',
					frameAncestors: appOrigin,
					runtime,
					scriptHash: cspSource(runtime)
				},
				async () => Response.json({ css: '', ...content })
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
	page.on('pageerror', (error) => unexpected.push(`error ${error.message}`));
	page.context().on('page', (opened) => unexpected.push(`new page ${opened.url()}`));
	await page.goto(`${appOrigin}/`);
	const element = page.locator('iframe[data-slot="interactive-promotion-frame"]');
	await expect(element).toBeVisible();
	const frame = (await element.elementHandle())!.contentFrame();
	return { frame: (await frame)!, unexpected };
}

const environmentOf = (frame: Frame, index = 0) =>
	frame.locator('unicorn-slot').nth(index).getAttribute('data-environment');

test('the studio hears what the runtime did', async ({ page }) => {
	const { unexpected } = await openPreview(page, {
		html: `<h1>Draft</h1>${slot}${slot}`,
		manifest: [sample('One'), sample('Two')]
	});
	await expect
		.poll(async () => (await studioLog(page)).statuses)
		.toEqual([{ type: 'status', state: 'mounted', mounted: 2, failed: 0 }]);
	expect(unexpected).toEqual([]);
});

test('a document the runtime refuses says so, and draws no outlines', async ({ page }) => {
	const { frame } = await openPreview(page, {
		html: `<h1>Draft</h1>${slot}${slot}`,
		manifest: [sample('Only one')]
	});
	await expect
		.poll(async () => (await studioLog(page)).statuses)
		.toEqual([{ type: 'status', state: 'refused' }]);
	await expect(frame.locator('unicorn-preview-overlay')).toHaveCount(0);
});

test('hovering a component outlines it with its name', async ({ page }) => {
	const { frame } = await openPreview(page, {
		html: `<h1>Draft</h1>${slot}<p>Between</p>${slot}`,
		manifest: [sample('One'), sample('Two')]
	});
	const box = frame.locator('unicorn-preview-overlay .box');
	await expect(box).toBeHidden();
	await frame.locator('unicorn-slot').nth(1).hover();
	await expect(box).toBeVisible();
	await expect(frame.locator('unicorn-preview-overlay .tab')).toHaveText('sample@1.0.0');
	await frame.locator('h1').hover();
	await expect(box).toBeHidden();
});

test('clicking a component selects it, and the click still reaches the component', async ({
	page
}) => {
	const { frame } = await openPreview(page, {
		html: `<h1>Draft</h1>${slot}${slot}`,
		manifest: [sample('One'), sample('Two')]
	});
	await frame.locator('unicorn-slot').nth(1).locator('button', { hasText: 'Open' }).click();
	await expect.poll(async () => (await studioLog(page)).selects).toEqual([1]);
	expect(await frame.evaluate(() => document.documentElement.dataset.engagement)).toBe('opened;');
	// Outside every component, nothing is selected.
	await frame.locator('h1').click();
	await page.waitForTimeout(200);
	expect((await studioLog(page)).selects).toEqual([1]);
});

test('the Reduced motion switch reaches the components', async ({ page }) => {
	const { frame } = await openPreview(page, {
		html: `<h1>Draft</h1>${slot}`,
		manifest: [sample('One')]
	});
	await expect.poll(() => environmentOf(frame)).toBe('light full');
	await page.evaluate(() =>
		(window as unknown as { setReducedMotion: (on: boolean) => void }).setReducedMotion(true)
	);
	await expect.poll(() => environmentOf(frame)).toBe('light reduced');
	await page.evaluate(() =>
		(window as unknown as { setReducedMotion: (on: boolean) => void }).setReducedMotion(false)
	);
	await expect.poll(() => environmentOf(frame)).toBe('light full');
});

test('a reader’s document sends no preview messages and draws no outlines', async ({ page }) => {
	const { frame } = await openPromotion(
		page,
		{ html: `<h1>Sale</h1>${slot}`, manifest: [sample('Sale ends')] },
		{ runtime: await fixtureRuntime(), parent: await appHostScript() }
	);
	await frame.locator('unicorn-slot').hover();
	await frame.locator('unicorn-slot button', { hasText: 'Open' }).click();
	await expect.poll(async () => (await bridgeLog(page)).engagements).toEqual(['opened']);
	const types = (await bridgeLog(page)).received.map((m) => (m as { type?: unknown }).type);
	expect(types).not.toContain('select');
	expect(types).not.toContain('status');
	await expect(frame.locator('unicorn-preview-overlay')).toHaveCount(0);
});

test('a preview isn’t served as a page of its own', async ({ page }) => {
	await openPreview(page, { html: `<h1>Draft</h1>${slot}`, manifest: [sample('One')] });
	const response = await page.goto(previewSrc);
	expect(response?.status()).toBe(403);
});
