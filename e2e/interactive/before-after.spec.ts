// before-after@1.0.0 in the real frame (issue 280; design 32, option 1): dragging and tapping the
// line, the keyboard, what a screen reader hears, touch that scrolls instead, and what it reports.
//
// The props go through `prepareInteractive`, exactly what `storeInteractiveArtifact` stores.
import { expect, test, type Frame, type Page } from '@playwright/test';
import { prepareInteractive } from '../../convex/lib/interactive/prepare';
import { registry } from '../../lib/interactive/registry';
import {
	appHostScript,
	bridgeLog,
	fixtureRuntime,
	openPromotion,
	runtimeState,
	shippedRuntime
} from './frame';

const slot = '<unicorn-slot></unicorn-slot>';
const pixel =
	'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const props = (more: Record<string, unknown> = {}) => ({
	title: 'Two weeks with us',
	before: { image: pixel, alt: 'A worn table' },
	after: { image: pixel, alt: 'The same table, restored' },
	...more
});

async function open(
	page: Page,
	sliders: unknown[] = [props()],
	{ runtime, html, parent }: { runtime?: string; html?: string; parent?: string } = {}
) {
	const manifest = sliders.map((p) => ({ name: 'before-after', version: '1.0.0', props: p }));
	const prepared = prepareInteractive(
		{
			// 320 wide, so the frame is 240 tall and fits the window.
			html: html ?? `<div style="width:320px">${manifest.map(() => slot).join('')}</div>`,
			css: '',
			manifest
		},
		registry
	);
	if (!prepared.ok) throw new Error(`Not storable: ${JSON.stringify(prepared)}`);
	const { frame, unexpected } = await openPromotion(page, prepared, {
		runtime: runtime ?? (await fixtureRuntime()),
		parent
	});
	expect(await runtimeState(frame)).toBe('mounted');
	return { frame, unexpected };
}

const inSlot = (frame: Frame, selector: string) => frame.locator(`unicorn-slot ${selector}`);
const slider = (frame: Frame) => frame.getByRole('slider', { name: 'Two weeks with us' });
const engagement = (frame: Frame) =>
	frame.evaluate(() => document.documentElement.dataset.engagement ?? '');
const text = (before: number) => `${before}% Before, ${100 - before}% After`;
const expectAt = (frame: Frame, before: number) =>
	expect(slider(frame)).toHaveAttribute('aria-valuetext', text(before));

/** The picture's box on the page, and a point `x` and `y` of the way across and down it. */
async function picture(frame: Frame) {
	const box = (await inSlot(frame, '.frame').first().boundingBox())!;
	return {
		box,
		at: (x: number, y = 0.25) => [box.x + box.width * x, box.y + box.height * y] as const
	};
}

test('it opens half and half, with both images described and nothing reported', async ({
	page
}) => {
	const { frame, unexpected } = await open(page);
	await expect(frame.getByRole('region', { name: 'Two weeks with us' })).toBeVisible();
	await expect(frame.getByRole('img', { name: 'A worn table' })).toBeVisible();
	await expect(frame.getByRole('img', { name: 'The same table, restored' })).toBeVisible();
	await expect(slider(frame)).toHaveValue('50');
	await expectAt(frame, 50);
	expect(await engagement(frame)).toBe('');
	expect(unexpected).toEqual([]);
});

test('a click anywhere brings the line there, exactly under the pointer', async ({ page }) => {
	const { frame } = await open(page);
	const { box, at } = await picture(frame);
	for (const across of [0.1, 0.75, 0.95]) {
		await page.mouse.click(...at(across));
		await expectAt(frame, Math.round(across * 100));
		for (const part of ['divider', 'handle']) {
			const line = (await inSlot(frame, `.${part}`).boundingBox())!;
			expect(Math.abs(line.x + line.width / 2 - box.x - box.width * across), part).toBeLessThan(1);
		}
	}
});

test('a drag follows the pointer, past the edges to either end, and stops on release', async ({
	page
}) => {
	const { frame } = await open(page);
	const { at } = await picture(frame);
	await page.mouse.move(...at(0.5));
	await page.mouse.down();
	await page.mouse.move(...at(0.3, 0.6), { steps: 5 });
	await expectAt(frame, 30);
	await page.mouse.move(...at(1.15), { steps: 5 });
	await expectAt(frame, 100);
	await page.mouse.move(...at(-0.03), { steps: 5 });
	await expectAt(frame, 0);
	await page.mouse.move(...at(0.4), { steps: 5 });
	await page.mouse.up();
	await page.mouse.move(...at(0.9), { steps: 5 });
	await expectAt(frame, 40);
});

test('each image is cut at the line', async ({ page }) => {
	const { frame } = await open(page);
	const { at } = await picture(frame);
	await page.mouse.click(...at(0.25));
	const seen = (x: number) =>
		inSlot(frame, '.frame').evaluate((node, across) => {
			const box = node.getBoundingClientRect();
			const root = node.getRootNode() as ShadowRoot;
			const found = root
				.elementsFromPoint(box.left + box.width * across, box.top + 20)
				.filter((one) => one.localName === 'img');
			return found.map((one) => (one as HTMLImageElement).alt);
		}, x);
	expect(await seen(0.2)).toEqual(['A worn table']);
	expect(await seen(0.3)).toEqual(['The same table, restored']);
});

test('the keyboard moves it by 5, and to either end', async ({ page }) => {
	const { frame } = await open(page);
	await slider(frame).focus();
	for (const [key, before] of [
		['ArrowRight', 55],
		['ArrowUp', 60],
		['ArrowLeft', 55],
		['ArrowDown', 50],
		['Home', 0],
		['ArrowLeft', 0],
		['End', 100],
		['ArrowRight', 100],
		['ArrowLeft', 95]
	] as const) {
		await page.keyboard.press(key);
		await expectAt(frame, before);
	}
	const outline = await inSlot(frame, '.frame').evaluate((n) => getComputedStyle(n).outlineStyle);
	expect(outline).toBe('solid');
});

test('after a click the arrow keys carry on from there', async ({ page }) => {
	const { frame } = await open(page);
	const { at } = await picture(frame);
	await page.mouse.click(...at(0.2));
	await expect(slider(frame)).toBeFocused();
	await page.keyboard.press('ArrowRight');
	await expectAt(frame, 25);
});

test('a finger drags sideways and taps, but an up or down swipe scrolls and moves nothing', async ({
	page,
	browserName
}) => {
	test.skip(browserName !== 'chromium', 'Real touches need the Chrome DevTools Protocol');
	const { frame } = await open(page, [props()], {
		html: `<div style="width:320px">${slot}</div><div style="height:1500px"></div>`
	});
	const { at } = await picture(frame);
	const cdp = await page.context().newCDPSession(page);
	const swipe = async (...points: (readonly [number, number])[]) => {
		for (const [n, [x, y]] of points.entries()) {
			const type = n === 0 ? 'touchStart' : 'touchMove';
			await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y }] });
			await page.waitForTimeout(20);
		}
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	};
	await swipe(at(0.2, 0.9), at(0.21, 0.7), at(0.21, 0.5), at(0.22, 0.3), at(0.22, 0.1));
	await expect.poll(() => frame.evaluate(() => scrollY)).toBeGreaterThan(40);
	await expectAt(frame, 50);
	expect(await engagement(frame)).toBe('');
	await frame.evaluate(() => scrollTo(0, 0));
	await swipe(at(0.5), at(0.55), at(0.65), at(0.7), at(0.8));
	await expectAt(frame, 80);
	await swipe(at(0.3));
	await expectAt(frame, 30);
});

test('the app hears one event name, however often the line moves', async ({ page }) => {
	const { frame, unexpected } = await open(page, [props()], { parent: await appHostScript() });
	const { at } = await picture(frame);
	await page.mouse.click(...at(0.37));
	await expect.poll(async () => (await bridgeLog(page)).engagements).toEqual(['compared']);
	await page.mouse.click(...at(0.83));
	await slider(frame).press('ArrowLeft');
	await page.waitForTimeout(200);
	const { engagements, received } = await bridgeLog(page);
	expect(engagements).toEqual(['compared']);
	const sent = JSON.stringify(received);
	for (const word of ['Two weeks', 'worn', '% Before']) expect(sent).not.toContain(word);
	expect(unexpected).toEqual([]);
});

test('its labels, shape and starting point can be set', async ({ page }) => {
	const own = {
		before: { image: pixel, alt: 'A', label: 'Avant' },
		after: { image: pixel, alt: 'B', label: 'Après' }
	};
	const { frame } = await open(page, [props({ ...own, aspect: 'portrait', start: 30 })]);
	await expect(slider(frame)).toHaveAttribute('aria-valuetext', '30% Avant, 70% Après');
	await expect(inSlot(frame, '.label')).toHaveText(['Avant', 'Après']);
	const { box } = await picture(frame);
	expect(box.height / box.width).toBeCloseTo(5 / 4, 1);
});

test('right to left, before stays on the left', async ({ page }) => {
	const { frame } = await open(page, [props()], {
		html: `<div dir="rtl" style="width:320px">${slot}</div>`
	});
	const { at } = await picture(frame);
	await page.mouse.click(...at(0.2));
	await expectAt(frame, 20);
	await page.keyboard.press('ArrowRight');
	await expectAt(frame, 25);
});

test('two in one promotion move on their own', async ({ page }) => {
	const { frame } = await open(page, [props(), props()], {
		html: `<div style="width:200px">${slot}${slot}</div>`
	});
	await slider(frame).nth(1).press('Home');
	await expect(slider(frame).nth(0)).toHaveValue('50');
	await expect(slider(frame).nth(1)).toHaveValue('0');
});

test('the shipped runtime mounts it', async ({ page }) => {
	const { frame, unexpected } = await open(page, [props()], { runtime: await shippedRuntime() });
	const { at } = await picture(frame);
	await page.mouse.click(...at(0.6));
	await expectAt(frame, 60);
	expect(unexpected).toEqual([]);
});
