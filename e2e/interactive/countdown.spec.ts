// countdown@1.0.0 in the real frame (issue 76; design 26, option 1), with the page's clock under
// the test's control: what it shows while counting, in the last hour and once ended, what it
// tells screen readers, the one `ended` event, reduced motion, and pausing off screen.
import { expect, test, type Frame, type Page } from '@playwright/test';
import { fixtureRuntime, openPromotion, runtimeState, shippedRuntime } from './frame';

const start = new Date('2026-11-29T12:00:00Z');
const second = 1_000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;
const slot = '<unicorn-slot></unicorn-slot>';

const countdown = (left: number, more: Record<string, unknown> = {}) => ({
	name: 'countdown',
	version: '1.0.0',
	props: {
		endsAt: new Date(start.getTime() + left).toISOString().replace('.000Z', 'Z'),
		label: 'Sale ends in',
		endedText: 'This sale has ended.',
		...more
	}
});

async function open(
	page: Page,
	manifest: unknown[],
	{ html = slot, css = '', runtime }: { html?: string; css?: string; runtime?: string } = {}
) {
	// Paused, so time moves only when a test runs the clock; left running, a slow browser loses
	// real seconds between checks. Paused a millisecond past the start, as the countdown ticks a
	// millisecond past each second, so `runFor(n seconds)` lands on the nth tick. Installed a
	// second early, since `pauseAt` only goes forward.
	await page.clock.install({ time: start.getTime() - second });
	await page.clock.pauseAt(start.getTime() + 1);
	const { frame, unexpected } = await openPromotion(
		page,
		{ html, css, manifest },
		{ runtime: runtime ?? (await fixtureRuntime()) }
	);
	expect(await runtimeState(frame)).toBe('mounted');
	return { frame, unexpected };
}

const timer = (frame: Frame) => frame.locator('unicorn-slot [role="timer"]');
const values = (frame: Frame) => frame.locator('unicorn-slot .unit:visible .value');
const labels = (frame: Frame) => frame.locator('unicorn-slot .unit:visible .label');
const engagement = (frame: Frame) =>
	frame.evaluate(() => document.documentElement.dataset.engagement ?? '');

test('it counts down in tiles, with whole units for screen readers', async ({ page }) => {
	const { frame, unexpected } = await open(page, [
		countdown(2 * day + 4 * hour + 13 * minute + 59 * second)
	]);
	await expect(values(frame)).toHaveText(['02', '04', '13', '59']);
	await expect(labels(frame)).toHaveText(['Days', 'Hours', 'Minutes', 'Seconds']);
	await expect(timer(frame)).toHaveAttribute('aria-label', 'Sale ends in 2 Days 4 Hours');
	// The tiles are hidden from screen readers, so seconds are never read out.
	await expect(frame.locator('unicorn-slot .tiles')).toHaveAttribute('aria-hidden', 'true');
	await page.clock.runFor(2 * second);
	await expect(values(frame)).toHaveText(['02', '04', '13', '57']);
	await expect(timer(frame)).toHaveAttribute('aria-label', 'Sale ends in 2 Days 4 Hours');
	expect(unexpected).toEqual([]);
});

test('days drop off, and the last hour takes the accent', async ({ page }) => {
	const { frame } = await open(page, [countdown(hour + 30 * second), countdown(23 * hour)], {
		html: slot + slot
	});
	const [first, later] = [
		frame.locator('unicorn-slot').nth(0),
		frame.locator('unicorn-slot').nth(1)
	];
	await expect(later.locator('.unit:visible .label')).toHaveText(['Hours', 'Minutes', 'Seconds']);
	await expect(first.locator('[role="timer"]')).not.toHaveClass(/final/);
	await page.clock.runFor(31 * second);
	await expect(first.locator('.unit:visible .value')).toHaveText(['00', '59', '59']);
	await expect(first.locator('[role="timer"]')).toHaveClass(/final/);
	await expect(first.locator('[role="timer"]')).toHaveAttribute(
		'aria-label',
		'Sale ends in 1 Hour 0 Minutes'
	);
	expect(
		await first.evaluate((slot) =>
			Array.from(slot.shadowRoot!.querySelectorAll('.value'), (v) => v.getAttribute('part'))
		)
	).toContain('value final');
});

test('when it ends while open, the ended text replaces the tiles and ended is reported once', async ({
	page
}) => {
	const { frame } = await open(page, [countdown(2 * second)]);
	await expect(timer(frame)).toHaveAttribute('aria-label', 'Sale ends in 1 Minute');
	await page.clock.runFor(3 * second);
	await expect(frame.locator('unicorn-slot [part="ended"]')).toHaveText('This sale has ended.');
	await expect(values(frame)).toHaveCount(0);
	await expect(timer(frame)).toHaveAttribute('aria-label', 'This sale has ended.');
	await page.clock.runFor(10 * second);
	expect(await engagement(frame)).toBe('ended;');
});

test('opened after the end, it shows the ended text and reports nothing', async ({ page }) => {
	const { frame } = await open(page, [countdown(-day)]);
	await expect(frame.locator('unicorn-slot [part="ended"]')).toHaveText('This sale has ended.');
	await page.clock.runFor(5 * second);
	expect(await engagement(frame)).toBe('');
});

test('minutes as the smallest unit, and the designer’s own labels', async ({ page }) => {
	const { frame } = await open(page, [
		countdown(3 * hour + 30 * second, {
			units: 'minutes',
			unitLabels: { days: 'Tage', hours: 'Std', minutes: 'Min', seconds: 'Sek' }
		})
	]);
	// Rounded up to the minute, so it never reads 0 before it ends.
	await expect(values(frame)).toHaveText(['03', '01']);
	await expect(labels(frame)).toHaveText(['Std', 'Min']);
	await expect(timer(frame)).toHaveAttribute('aria-label', 'Sale ends in 3 Std 1 Min');
});

test('new numbers slide in, except with reduced motion', async ({ page }) => {
	const animation = (frame: Frame) =>
		frame.evaluate(() => {
			const digits = document
				.querySelector('unicorn-slot')!
				.shadowRoot!.querySelectorAll<HTMLElement>('.unit:not([hidden]) .digits');
			return getComputedStyle(digits[digits.length - 1]).animationName;
		});
	const { frame } = await open(page, [countdown(10 * minute)]);
	const seconds = values(frame).last();
	// Ticking starts with the visibility observer's first report, which a slow browser can deliver
	// after the clock has run, so wait for the new number before reading how it arrived.
	await page.clock.runFor(second);
	await expect(seconds).toHaveText('59');
	expect(await animation(frame)).toBe('countdown-in');

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.clock.runFor(second);
	await expect(seconds).toHaveText('58');
	expect(await animation(frame)).toBe('none');
});

test('it stops while scrolled out of view, and catches up when it comes back', async ({ page }) => {
	const { frame } = await open(page, [countdown(10 * minute)], {
		html: `<div class="spacer"></div>${slot}`,
		css: '.spacer { height: 3000px; }'
	});
	const seconds = frame.locator('unicorn-slot .unit:visible .value').last();
	await expect(seconds).toHaveText('00');
	await page.clock.runFor(5 * second);
	// Off screen it hasn't drawn since it mounted.
	await expect(seconds).toHaveText('00');
	await frame.locator('unicorn-slot').scrollIntoViewIfNeeded();
	await expect(seconds).toHaveText('55');
});

test('the shipped runtime mounts it', async ({ page }) => {
	const { frame, unexpected } = await open(page, [countdown(hour * 5)], {
		runtime: await shippedRuntime()
	});
	await expect(values(frame)).toHaveText(['05', '00', '00']);
	expect(unexpected).toEqual([]);
});
