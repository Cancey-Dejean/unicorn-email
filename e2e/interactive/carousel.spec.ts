// carousel@1.0.0 in the real frame (issue 76; design 27, option 2): the row of cards it draws,
// the arrows and what they tell screen readers, the `browsed` and `opened` events, a card's link
// reaching the app through the bridge, reduced motion, two cards in view, and images limited by
// the frame's CSP.
import { expect, test, type Frame, type Page } from '@playwright/test';
import {
	appHostScript,
	bridgeLog,
	fixtureRuntime,
	openPromotion,
	runtimeState,
	shippedRuntime,
	violations
} from './frame';

const slot = '<unicorn-slot></unicorn-slot>';
/** A real 1×1 PNG, so nothing is fetched: the frame's CSP allows `data:` images. */
const pixel =
	'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const titles = [
	'The Fellside dining table',
	'The Larch writing desk',
	'The Ash hall bench',
	'The Kinver sideboard',
	'A pair of Ely chairs'
];

const carousel = (more: Record<string, unknown> = {}, slides?: unknown[]) => ({
	name: 'carousel',
	version: '1.0.0',
	props: {
		label: 'Winter collection',
		slides:
			slides ??
			titles.map((title, i) => ({
				image: pixel,
				alt: `Photo of ${title}`,
				title,
				caption: `Caption ${i + 1}`,
				link: `https://alder-oak.example/${i + 1}`,
				linkText: 'See it'
			})),
		...more
	}
});

async function open(
	page: Page,
	manifest: unknown[],
	{ runtime, parent = '' }: { runtime?: string; parent?: string } = {}
) {
	const { frame, unexpected } = await openPromotion(
		page,
		{ html: manifest.map(() => slot).join(''), manifest },
		{ runtime: runtime ?? (await fixtureRuntime()), parent }
	);
	expect(await runtimeState(frame)).toBe('mounted');
	return { frame, unexpected };
}

const inSlot = (frame: Frame, selector: string) => frame.locator(`unicorn-slot ${selector}`);
const engagement = (frame: Frame) =>
	frame.evaluate(() => document.documentElement.dataset.engagement ?? '');
const scrollLeft = (frame: Frame) =>
	frame.evaluate(
		() => document.querySelector('unicorn-slot')!.shadowRoot!.querySelector('.row')!.scrollLeft
	);
/**
 * Where the first card after the first one starts, which is how far one arrow press moves. In
 * whole pixels, as `offsetLeft` is, while Firefox reports `scrollLeft` to a fraction of one, so
 * positions are compared to within a pixel.
 */
const step = (frame: Frame) =>
	frame.evaluate(() => {
		const cards = document.querySelector('unicorn-slot')!.shadowRoot!.querySelectorAll('li');
		return (cards[1] as HTMLElement).offsetLeft - (cards[0] as HTMLElement).offsetLeft;
	});

test('it draws a row of cards under its label, with images that keep their alt text', async ({
	page
}) => {
	const { frame, unexpected } = await open(page, [carousel()]);
	await expect(inSlot(frame, '[part="heading"]')).toHaveText('Winter collection');
	await expect(inSlot(frame, 'section')).toHaveAttribute('aria-roledescription', 'carousel');
	await expect(inSlot(frame, 'section')).toHaveAccessibleName('Winter collection');
	await expect(inSlot(frame, 'li [part="title"]')).toHaveText(titles);
	await expect(inSlot(frame, 'li [part="caption"]').first()).toHaveText('Caption 1');
	await expect(inSlot(frame, 'img').first()).toHaveAttribute('alt', `Photo of ${titles[0]}`);
	// Landscape by default.
	expect(
		await inSlot(frame, 'img')
			.first()
			.evaluate((img) => getComputedStyle(img).aspectRatio)
	).toBe('4 / 3');
	// The next card peeks in: the first is narrower than the row.
	const [card, row] = await Promise.all([
		inSlot(frame, 'li').first().boundingBox(),
		inSlot(frame, '.row').boundingBox()
	]);
	expect(card!.width).toBeLessThan(row!.width * 0.8);
	await expect(inSlot(frame, '[part="previous"]')).toBeDisabled();
	await expect(inSlot(frame, '[part="next"]')).toBeEnabled();
	expect(unexpected).toEqual([]);
});

test('the arrows move one card, say where the reader is, and report browsed once', async ({
	page
}) => {
	const { frame } = await open(page, [carousel()]);
	const next = inSlot(frame, '[part="next"]');
	const previous = inSlot(frame, '[part="previous"]');
	const one = await step(frame);
	await next.click();
	await expect.poll(async () => Math.abs((await scrollLeft(frame)) - one)).toBeLessThan(1);
	await expect(inSlot(frame, '[aria-live="polite"]')).toHaveText(`2 of 5: ${titles[1]}`);
	await expect(previous).toBeEnabled();
	// To the end of the row: the last card counts as current there, and next stops.
	for (let i = 0; i < 4 && (await next.isEnabled()); i++) {
		await next.click();
		await page.waitForTimeout(600);
	}
	await expect(next).toBeDisabled();
	await expect(inSlot(frame, '[aria-live="polite"]')).toHaveText(`5 of 5: ${titles[4]}`);
	await previous.click();
	await expect(next).toBeEnabled();
	expect(await engagement(frame)).toBe('browsed;');
});

test('a card’s link reaches the app through the bridge, and opening it reports opened', async ({
	page
}) => {
	const { frame, unexpected } = await open(page, [carousel()], { parent: await appHostScript() });
	const link = inSlot(frame, 'li [part="link"]').first();
	// A button, not an <a href>: the frame never opens a tab itself.
	await expect(link).toHaveRole('button');
	await expect(link).toHaveText('See it');
	await link.click();
	await expect
		.poll(async () => (await bridgeLog(page)).navigations)
		.toEqual(['https://alder-oak.example/1']);
	await expect.poll(async () => (await bridgeLog(page)).engagements).toEqual(['opened']);
	expect(unexpected).toEqual([]);
});

test('with a link but no link text, the title is the link; without a link there is none', async ({
	page
}) => {
	const { frame } = await open(page, [
		carousel({}, [
			{ image: pixel, alt: 'A table', title: 'The table', link: 'https://alder-oak.example/t' },
			{ image: pixel, alt: 'A desk', title: 'The desk' }
		])
	]);
	const cards = inSlot(frame, 'li');
	await expect(cards.nth(0).locator('button[part="title"]')).toHaveText('The table');
	await expect(cards.nth(0).locator('[part="link"]')).toHaveCount(0);
	await expect(cards.nth(1).locator('button')).toHaveCount(0);
	await expect(cards.nth(1).locator('[part="caption"]')).toHaveCount(0);
});

test('with reduced motion the arrows jump instead of gliding', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const { frame } = await open(page, [carousel()]);
	const one = await step(frame);
	// Read in the same task as the click: a smooth scroll would still be at the start.
	const after = await frame.evaluate(() => {
		const root = document.querySelector('unicorn-slot')!.shadowRoot!;
		(root.querySelector('[part="next"]') as HTMLButtonElement).click();
		return root.querySelector('.row')!.scrollLeft;
	});
	expect(Math.abs(after - one)).toBeLessThan(1);
});

test('square images, and two cards and a bit on a wide pane', async ({ page }) => {
	const { frame } = await open(page, [carousel({ aspect: 'square', perView: 'two' })]);
	expect(
		await inSlot(frame, 'img')
			.first()
			.evaluate((img) => getComputedStyle(img).aspectRatio)
	).toBe('1 / 1');
	const [card, row] = await Promise.all([
		inSlot(frame, 'li').first().boundingBox(),
		inSlot(frame, '.row').boundingBox()
	]);
	expect(card!.width).toBeLessThan(row!.width / 2);
});

test('an image from anywhere but the asset route or data: is refused by the frame’s CSP', async ({
	page
}) => {
	const { frame, unexpected } = await open(page, [
		carousel({}, [
			{ image: 'https://tracker.test/pixel.png', alt: 'A table', title: 'The table' },
			{ image: pixel, alt: 'A desk', title: 'The desk' }
		])
	]);
	await expect
		.poll(() => violations(frame))
		.toContainEqual(expect.stringMatching(/^img-src https:\/\/tracker\.test/));
	expect(unexpected).toEqual([]);
});

test('the shipped runtime mounts it', async ({ page }) => {
	const { frame, unexpected } = await open(page, [carousel()], {
		runtime: await shippedRuntime()
	});
	await expect(inSlot(frame, 'li [part="title"]')).toHaveText(titles);
	expect(unexpected).toEqual([]);
});
