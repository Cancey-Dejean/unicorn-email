// The kill switch as a reader's browser sees it (threat model T11; issue 76). The parent page runs
// the app's real `PromotionView` with the link the queries would give: none when the
// `interactivePromotions` flag is off or a component is withdrawn, so nothing may reach the third
// origin; a link otherwise, so the interactive frame loads. A frame that navigates itself away
// falls back to the static version.
import { expect, test, type Page } from '@playwright/test';
import { handleFrameRequest } from '../../lib/interactive/frames/handler';
import { bundleRuntime } from '../../scripts/bundle-runtime';
import { cspSource, fixtureRuntime, framesOrigin } from './frame';

const appOrigin = 'https://app.test';
const link = `${framesOrigin}/p/k57abcdefghij0123456789?p=j97abcdefghij0123456789&e=${Date.now() + 3_600_000}&s=${'a'.repeat(64)}`;

let view: Promise<string> | undefined;
const viewScript = () =>
	(view ??= bundleRuntime('e2e/interactive/promotion-view-entry.tsx', { appAliases: true }));

/** Opens the app page with `PromotionView` given `interactiveLink`; returns the frames requests. */
async function openView(page: Page, interactiveLink: { url: string } | null) {
	const runtime = await fixtureRuntime();
	const framesRequests: string[] = [];
	const unexpected: string[] = [];
	await page.route('**/*', async (route) => {
		const url = new URL(route.request().url());
		if (url.origin === appOrigin && url.pathname === '/') {
			return route.fulfill({
				// The bundle has non-ASCII text in it.
				contentType: 'text/html; charset=utf-8',
				body: `<!doctype html><html><body><div id="app"></div><script>window.interactiveLink = ${JSON.stringify(interactiveLink)}</script><script>${await viewScript()}</script></body></html>`
			});
		}
		if (url.origin === framesOrigin) {
			framesRequests.push(url.href);
			const response = await handleFrameRequest(
				new Request(url),
				{
					convexSite: 'https://site.convex.site',
					frameAncestors: appOrigin,
					runtime,
					scriptHash: cspSource(runtime)
				},
				async () =>
					Response.json({
						html: '<h1>Interactive</h1><unicorn-slot></unicorn-slot>',
						css: '',
						manifest: [{ name: 'countdown', version: '1.0.0', props: { label: 'Sale ends' } }]
					})
			);
			return route.fulfill({
				status: response.status,
				headers: Object.fromEntries(response.headers),
				body: await response.text()
			});
		}
		if (url.origin === 'https://elsewhere.test') {
			return route.fulfill({ contentType: 'text/html', body: '<p>Elsewhere</p>' });
		}
		unexpected.push(url.href);
		return route.abort();
	});
	page.on('pageerror', (error) => unexpected.push(`error ${error.message}`));
	await page.goto(`${appOrigin}/`);
	return { framesRequests, unexpected };
}

const staticFrame = (page: Page) => page.locator('iframe[data-slot="promotion-frame"]');
const interactiveFrame = (page: Page) =>
	page.locator('iframe[data-slot="interactive-promotion-frame"]');

test('with no interactive link, the static version shows and nothing reaches the third origin', async ({
	page
}) => {
	const { framesRequests, unexpected } = await openView(page, null);
	await expect(staticFrame(page)).toBeVisible();
	await expect(
		page.frameLocator('iframe[data-slot="promotion-frame"]').getByRole('heading')
	).toHaveText('Static fallback');
	await expect(interactiveFrame(page)).toHaveCount(0);
	await page.waitForTimeout(500);
	expect(framesRequests).toEqual([]);
	expect(unexpected).toEqual([]);
});

test('with a link, the interactive version loads from the third origin, sandboxed', async ({
	page
}) => {
	const { framesRequests, unexpected } = await openView(page, { url: link });
	await expect(interactiveFrame(page)).toHaveAttribute(
		'sandbox',
		'allow-scripts allow-popups allow-popups-to-escape-sandbox'
	);
	await expect(
		page
			.frameLocator('iframe[data-slot="interactive-promotion-frame"]')
			.locator('unicorn-slot .label')
	).toHaveText('Sale ends');
	await expect(staticFrame(page)).toHaveCount(0);
	expect(framesRequests).toEqual([link]);
	expect(unexpected).toEqual([]);
});

test('a frame that navigates itself away is replaced by the static version', async ({ page }) => {
	const { unexpected } = await openView(page, { url: link });
	const interactive = page.frameLocator('iframe[data-slot="interactive-promotion-frame"]');
	await expect(interactive.locator('unicorn-slot .label')).toHaveText('Sale ends');
	const frame = page.frames().find((candidate) => candidate.url().startsWith(framesOrigin))!;
	await frame.evaluate(() => {
		location.href = 'https://elsewhere.test/';
	});
	await expect(staticFrame(page)).toBeVisible();
	await expect(interactiveFrame(page)).toHaveCount(0);
	expect(unexpected).toEqual([]);
});
