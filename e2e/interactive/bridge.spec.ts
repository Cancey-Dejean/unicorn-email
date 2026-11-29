// The bridge in real browsers (ADR-004, "The bridge"; threat model T6). The parent page runs the
// app's real `connectAppHost` against the promotion's frame. Messages that aren't from that frame,
// aren't exactly one of the three types, or come too fast are dropped; so is everything after the
// frame navigates itself away.
import { expect, test, type Page } from '@playwright/test';
import { appHostScript, bridgeLog, fixtureRuntime, openPromotion } from './frame';

const slot = '<unicorn-slot></unicorn-slot>';
const countdown = { name: 'countdown', version: '1.0.0', props: { label: 'Sale ends' } };

async function open(page: Page, extra = '') {
	return openPromotion(
		page,
		{ html: `<h1>Sale</h1>${slot}`, manifest: [countdown] },
		{ runtime: await fixtureRuntime(), parent: `${await appHostScript()}${extra}` }
	);
}

/** Posts `messages` to the parent from inside the promotion's frame, as a hostile component would. */
async function postFromFrame(frame: import('@playwright/test').Frame, messages: unknown[]) {
	await frame.evaluate((all) => {
		for (const message of all) parent.postMessage(message, '*');
	}, messages);
}

test('the frame reports its height, and the app clamps it', async ({ page }) => {
	const { frame } = await open(page);
	await expect.poll(async () => (await bridgeLog(page)).heights.length).toBeGreaterThan(0);
	await postFromFrame(frame, [
		{ type: 'height', height: 1, unicorn: 1 },
		{ type: 'height', height: 10_000, unicorn: 1 }
	]);
	await expect.poll(async () => (await bridgeLog(page)).heights.slice(-2)).toEqual([80, 10_000]);
});

test('engagement arrives once per event name, and only listed events', async ({ page }) => {
	const { frame } = await open(page);
	const button = frame.locator('unicorn-slot button', { hasText: 'Open' });
	await button.click();
	await button.click();
	await expect.poll(async () => (await bridgeLog(page)).engagements).toEqual(['opened']);
});

test('a link the reader clicks in a component reaches the app', async ({ page }) => {
	const { frame } = await open(page);
	await frame.locator('unicorn-slot .visit').click();
	await expect
		.poll(async () => (await bridgeLog(page)).navigations)
		.toEqual(['https://alder-oak.example/sale']);
});

test('messages that aren’t exactly one of the three types are dropped', async ({ page }) => {
	const { frame } = await open(page);
	await expect.poll(async () => (await bridgeLog(page)).heights.length).toBeGreaterThan(0);
	const before = await bridgeLog(page);
	await postFromFrame(frame, [
		{ type: 'height', height: 500 },
		{ type: 'height', height: 500, unicorn: 1, extra: true },
		{ type: 'height', height: '500', unicorn: 1 },
		{ type: 'height', height: 1e9, unicorn: 1 },
		{ type: 'navigate', url: 'javascript:alert(document.cookie)', unicorn: 1 },
		{ type: 'navigate', url: 'http://plain.example', unicorn: 1 },
		{ type: 'engagement', event: 'reader 42 clicked slide 3', unicorn: 1 },
		{ type: 'cookie', unicorn: 1 },
		'height:500',
		[1, 2, 3]
	]);
	await page.waitForTimeout(300);
	const after = await bridgeLog(page);
	expect(after.heights).toEqual(before.heights);
	expect(after.navigations).toEqual([]);
	expect(after.engagements).toEqual([]);
});

test('messages from anywhere but the promotion’s frame are dropped', async ({ page }) => {
	// Another frame, and the parent page itself, post well-formed messages.
	const other = `<iframe sandbox="allow-scripts" srcdoc="<script>parent.postMessage({ type: 'height', height: 777, unicorn: 1 }, '*'); parent.postMessage({ type: 'engagement', event: 'opened', unicorn: 1 }, '*')</script>"></iframe>`;
	await open(page, other);
	await page.evaluate(() => {
		window.postMessage({ type: 'height', height: 888, unicorn: 1 }, '*');
		window.postMessage({ type: 'engagement', event: 'opened', unicorn: 1 }, '*');
	});
	await page.waitForTimeout(300);
	const log = await bridgeLog(page);
	expect(log.heights).not.toContain(777);
	expect(log.heights).not.toContain(888);
	expect(log.engagements).toEqual([]);
});

test('a flood is rate-limited', async ({ page }) => {
	const { frame } = await open(page);
	await page.waitForTimeout(1_100);
	const before = (await bridgeLog(page)).heights.length;
	await postFromFrame(
		frame,
		Array.from({ length: 500 }, (_, i) => ({ type: 'height', height: 100 + i, unicorn: 1 }))
	);
	await page.waitForTimeout(300);
	expect((await bridgeLog(page)).heights.length - before).toBeLessThanOrEqual(30);
});

test('the frame hears the environment, only from the app', async ({ page }) => {
	const { frame } = await open(page);
	await page.evaluate(() => {
		const host = (window as unknown as { bridgeHost: { sendEnvironment: (e: object) => void } })
			.bridgeHost;
		host.sendEnvironment({ theme: 'dark', reducedMotion: true, width: 600 });
	});
	await expect(frame.locator('unicorn-slot')).toHaveAttribute('data-environment', 'dark reduced');
	await expect(frame.locator('html')).toHaveAttribute('data-unicorn-theme', 'dark');
	// The frame posting an environment to itself changes nothing: only its parent is heard.
	await frame.evaluate(() =>
		window.postMessage(
			{ type: 'environment', theme: 'light', reducedMotion: false, width: 1, unicorn: 1 },
			'*'
		)
	);
	await page.waitForTimeout(200);
	await expect(frame.locator('html')).toHaveAttribute('data-unicorn-theme', 'dark');
});

test('once the frame has navigated itself away, nothing more from it is accepted', async ({
	page
}) => {
	const { frame } = await open(page);
	await frame.evaluate(() => {
		location.href = 'https://elsewhere.test/';
	});
	await expect.poll(async () => (await bridgeLog(page)).left).toBe(true);
	await page.waitForTimeout(400);
	// The page it went to posts once while loading, which can still arrive (it is one of the three
	// bounded types, as any component could send), and again after loading, which never does.
	expect((await bridgeLog(page)).heights).not.toContain(5555);
});

test('a link no one clicked is never opened', async ({ page }) => {
	const { frame } = await open(page);
	// From a timer, well after any activation: the frame asks to open a tab on its own.
	await frame.evaluate(
		() =>
			new Promise<void>((done) =>
				setTimeout(() => {
					parent.postMessage({ type: 'navigate', url: 'https://ads.example/', unicorn: 1 }, '*');
					done();
				}, 6_000)
			)
	);
	await page.waitForTimeout(200);
	expect((await bridgeLog(page)).navigations).toEqual([]);
});
