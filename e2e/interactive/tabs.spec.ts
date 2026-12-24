// tabs@1.0.0 in the real frame (issue 280; design 30, option 1): the row of names and the one
// panel showing, panels as sanitized rich text, changing tab with the pointer and the keyboard,
// the `switched` event, a height that never changes, a row too long for the pane, and reduced
// motion.
//
// The props go through `prepareInteractive`, exactly what `storeInteractiveArtifact` stores, so
// each panel is the sanitizer's output, as readers get it.
import { expect, test, type Frame, type Page } from '@playwright/test';
import { prepareInteractive } from '../../convex/lib/interactive/prepare';
import { registry } from '../../lib/interactive/registry';
import { fixtureRuntime, openPromotion, runtimeState, shippedRuntime } from './frame';

const slot = '<unicorn-slot></unicorn-slot>';

const titles = ['Materials', 'Sizes', 'Returns'];

const bodies = [
	'<p>Solid European oak, <strong>never veneer</strong>.</p>',
	'<p>All 75 cm high.</p><ul><li>160 cm seats six</li><li>200 cm seats eight</li><li>240 cm seats ten</li></ul>',
	'<p>Within 30 days. Read the <a href="https://alder-oak.example/returns">returns policy</a>.</p>'
];

const tabs = (names = titles) => ({
	name: 'tabs',
	version: '1.0.0',
	props: {
		label: 'About the Fjord table',
		items: names.map((title, i) => ({ title, body: bodies[i % bodies.length] }))
	}
});

async function open(
	page: Page,
	manifest: unknown[],
	{ runtime, html }: { runtime?: string; html?: string } = {}
) {
	const prepared = prepareInteractive(
		{ html: html ?? manifest.map(() => slot).join(''), css: '', manifest },
		registry
	);
	if (!prepared.ok) throw new Error(`Not storable: ${JSON.stringify(prepared)}`);
	const { frame, unexpected } = await openPromotion(page, prepared, {
		runtime: runtime ?? (await fixtureRuntime())
	});
	expect(await runtimeState(frame)).toBe('mounted');
	return { frame, unexpected };
}

const inSlot = (frame: Frame, selector: string) => frame.locator(`unicorn-slot ${selector}`);
const engagement = (frame: Frame) =>
	frame.evaluate(() => document.documentElement.dataset.engagement ?? '');

/** Checks that tab `n` is the one selected, the only one in the tab order, and its panel shows. */
async function expectChosen(frame: Frame, n: number, count = titles.length) {
	for (let i = 0; i < count; i++) {
		const tab = inSlot(frame, '[part="tab"]').nth(i);
		await expect(tab).toHaveAttribute('aria-selected', String(i === n));
		await expect(tab).toHaveAttribute('tabindex', i === n ? '0' : '-1');
		await expect(inSlot(frame, '[part="panel"]').nth(i)).toBeVisible({ visible: i === n });
	}
}

/** How far the line's edges are from the chosen tab's. */
const lineOff = (frame: Frame) =>
	inSlot(frame, '[part="indicator"]').evaluate((line) => {
		const tab = line.parentElement!.querySelector('[aria-selected="true"]')!;
		const [a, b] = [line.getBoundingClientRect(), tab.getBoundingClientRect()];
		return Math.max(Math.abs(a.left - b.left), Math.abs(a.right - b.right));
	});

test('it draws a named tab list with the first panel showing', async ({ page }) => {
	const { frame, unexpected } = await open(page, [tabs()]);
	await expect(inSlot(frame, '[role="tablist"]')).toHaveAccessibleName('About the Fjord table');
	await expect(inSlot(frame, '[role="tab"]')).toHaveText(titles);
	await expect(inSlot(frame, '[role="tab"]').first()).toHaveAccessibleName('Materials');
	await expect(inSlot(frame, '[role="tabpanel"]').first()).toHaveAccessibleName('Materials');
	await expectChosen(frame, 0);
	await expect.poll(() => lineOff(frame)).toBeLessThan(1);
	expect(await engagement(frame)).toBe('');
	expect(unexpected).toEqual([]);
});

test('a panel is its sanitized markup, and a link in it is a plain link', async ({ page }) => {
	const { frame } = await open(page, [tabs()]);
	await expect(inSlot(frame, '[part="panel"] strong').first()).toHaveText('never veneer');
	await inSlot(frame, '[part="tab"]').nth(2).click();
	const link = inSlot(frame, '[part="panel"] a');
	await expect(link).toBeVisible();
	await expect(link).toHaveAttribute('href', 'https://alder-oak.example/returns');
	await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
	// No target of its own: the frame's <base target="_blank"> opens it in a new tab.
	await expect(link).not.toHaveAttribute('target', /.*/);
});

test('choosing tabs moves the line and reports switched once', async ({ page }) => {
	const { frame } = await open(page, [tabs()]);
	const names = inSlot(frame, '[part="tab"]');
	await names.nth(0).click();
	await page.waitForTimeout(200);
	expect(await engagement(frame), 'the chosen tab again is no change').toBe('');
	await names.nth(1).click();
	await expectChosen(frame, 1);
	await expect.poll(() => lineOff(frame)).toBeLessThan(1);
	await names.nth(2).click();
	await expectChosen(frame, 2);
	await expect.poll(() => lineOff(frame)).toBeLessThan(1);
	await expect.poll(() => engagement(frame)).toBe('switched;');
});

test('nothing moves when the reader changes tab: not what follows, nor the names', async ({
	page
}) => {
	const { frame } = await open(page, [tabs()], { html: `${slot}<p id="after">After</p>` });
	const positions = () =>
		frame.evaluate(() => [
			document.querySelector('p')!.getBoundingClientRect().top,
			...[
				...document.querySelector('unicorn-slot')!.shadowRoot!.querySelectorAll('[part="tab"]')
			].map((tab) => tab.getBoundingClientRect().left)
		]);
	const before = await positions();
	for (const n of [1, 2]) {
		await inSlot(frame, '[part="tab"]').nth(n).click();
		const now = await positions();
		now.forEach((at, i) => expect(Math.abs(at - before[i])).toBeLessThan(0.5));
	}
});

test('the arrow keys, Home and End change tab, and Tab goes into the panel', async ({ page }) => {
	const { frame } = await open(page, [tabs()]);
	const names = inSlot(frame, '[part="tab"]');
	await names.first().focus();
	for (const [key, n] of [
		['ArrowRight', 1],
		['ArrowRight', 2],
		['ArrowRight', 0],
		['ArrowLeft', 2],
		['Home', 0],
		['End', 2]
	] as const) {
		await page.keyboard.press(key);
		await expect(names.nth(n)).toBeFocused();
		await expectChosen(frame, n);
	}
	await page.keyboard.press('Tab');
	await expect(inSlot(frame, '[part="panel"]').nth(2)).toBeFocused();
});

test('reading right to left, the arrow keys go the other way', async ({ page }) => {
	const { frame } = await open(page, [tabs()], { html: `<div dir="rtl">${slot}</div>` });
	await inSlot(frame, '[part="tab"]').first().focus();
	await page.keyboard.press('ArrowLeft');
	await expectChosen(frame, 1);
	await expect.poll(() => lineOff(frame)).toBeLessThan(1);
	await page.keyboard.press('ArrowRight');
	await expectChosen(frame, 0);
});

for (const dir of ['ltr', 'rtl']) {
	test(`a row too long for the pane scrolls and fades where there is more (${dir})`, async ({
		page
	}) => {
		const many = Array.from({ length: 8 }, (_, i) => `A longer tab name ${i + 1}`);
		const { frame } = await open(page, [tabs(many)], { html: `<div dir="${dir}">${slot}</div>` });
		const row = inSlot(frame, '.row');
		const [first, last] = dir === 'ltr' ? ['before', 'after'] : ['after', 'before'];
		await expect(row).toHaveClass(`row ${last}`);
		expect(
			await frame.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth
			),
			'the promotion itself never scrolls sideways'
		).toBeLessThanOrEqual(0);
		await inSlot(frame, '[part="tab"]').first().focus();
		await page.keyboard.press('End');
		await expectChosen(frame, 7, 8);
		await expect(row).toHaveClass(`row ${first}`);
		await expect(inSlot(frame, '[part="tab"]').last()).toBeInViewport({ ratio: 0.99 });
		await page.keyboard.press('Home');
		await expect(row).toHaveClass(`row ${last}`);
	});
}

test('with reduced motion nothing animates', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const { frame } = await open(page, [tabs()]);
	await inSlot(frame, '[part="tab"]').nth(1).click();
	for (const part of ['tab', 'indicator', 'panel']) {
		const duration = await inSlot(frame, `[part="${part}"]`)
			.first()
			.evaluate((node) => getComputedStyle(node).transitionDuration);
		expect(duration, part).toBe('0s');
	}
});

test('the shipped runtime mounts it', async ({ page }) => {
	const { frame, unexpected } = await open(page, [tabs()], { runtime: await shippedRuntime() });
	await expect(inSlot(frame, '[part="tab"]')).toHaveText(titles);
	expect(unexpected).toEqual([]);
});
