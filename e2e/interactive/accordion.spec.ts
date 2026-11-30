// accordion@1.0.0 in the real frame (issue 280; design 28, option 2): the cards it draws under
// its label, answers as sanitized rich text, opening them with the pointer and the keyboard, the
// `expanded` event, `openFirst` and `allowMultiple`, and reduced motion.
//
// The props go through `prepareInteractive`, exactly what `storeInteractiveArtifact` stores, so
// each answer is the sanitizer's output, as readers get it.
import { expect, test, type Frame, type Page } from '@playwright/test';
import { prepareInteractive } from '../../convex/lib/interactive/prepare';
import { registry } from '../../lib/interactive/registry';
import { fixtureRuntime, openPromotion, runtimeState, shippedRuntime } from './frame';

const slot = '<unicorn-slot></unicorn-slot>';

const titles = [
	'How long does a made-to-order piece take?',
	'What does delivery cost?',
	'Can I return a made-to-order piece?'
];

const bodies = [
	'<p>Six to eight weeks. We send a photo <strong>before it ships</strong>.</p>',
	'<p>Free over $800. Otherwise:</p><ul><li>$45 for a chair</li><li>$120 for a table</li></ul>',
	'<p>Yes, within 30 days. Read the <a href="https://alder-oak.example/returns">returns policy</a>.</p>'
];

const accordion = (more: Record<string, unknown> = {}) => ({
	name: 'accordion',
	version: '1.0.0',
	props: {
		label: 'Before you order',
		items: titles.map((title, i) => ({ title, body: bodies[i] })),
		...more
	}
});

async function open(page: Page, manifest: unknown[], { runtime }: { runtime?: string } = {}) {
	const prepared = prepareInteractive(
		{ html: manifest.map(() => slot).join(''), css: '', manifest },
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
const openStates = (frame: Frame) =>
	frame.evaluate(() =>
		[...document.querySelector('unicorn-slot')!.shadowRoot!.querySelectorAll('details')].map(
			(d) => d.open
		)
	);

test('it draws a card for each question under its label, all closed', async ({ page }) => {
	const { frame, unexpected } = await open(page, [accordion()]);
	await expect(inSlot(frame, '[part="heading"]')).toHaveText('Before you order');
	await expect(inSlot(frame, 'section')).toHaveAccessibleName('Before you order');
	await expect(inSlot(frame, '[part="summary"]')).toHaveText(titles);
	expect(await openStates(frame)).toEqual([false, false, false]);
	await expect(inSlot(frame, '[part="body"]').first()).toBeHidden();
	expect(unexpected).toEqual([]);
});

test('an answer is its sanitized markup, and a link in it is a plain link', async ({ page }) => {
	const { frame } = await open(page, [accordion({ openFirst: true, allowMultiple: true })]);
	await expect(inSlot(frame, '[part="body"] strong').first()).toHaveText('before it ships');
	await inSlot(frame, '[part="summary"]').nth(1).click();
	await expect(inSlot(frame, '[part="body"] li')).toHaveText([
		'$45 for a chair',
		'$120 for a table'
	]);
	await inSlot(frame, '[part="summary"]').nth(2).click();
	const link = inSlot(frame, '[part="body"] a');
	await expect(link).toHaveAttribute('href', 'https://alder-oak.example/returns');
	await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
	// No target of its own: the frame's <base target="_blank"> opens it in a new tab.
	await expect(link).not.toHaveAttribute('target', /.*/);
});

test('opening answers reports expanded once, and several stay open', async ({ page }) => {
	const { frame } = await open(page, [accordion()]);
	const summaries = inSlot(frame, '[part="summary"]');
	await summaries.nth(0).click();
	await expect(inSlot(frame, '[part="body"]').first()).toBeVisible();
	await summaries.nth(2).click();
	await summaries.nth(0).click();
	await summaries.nth(0).click();
	await expect.poll(() => openStates(frame)).toEqual([true, false, true]);
	await expect.poll(() => engagement(frame)).toBe('expanded;');
	// The open card takes its tint, once its 200ms fade has run.
	const background = (n: number) =>
		inSlot(frame, '[part="item"]')
			.nth(n)
			.evaluate((card) => getComputedStyle(card).backgroundColor);
	const closed = await background(1);
	await expect.poll(() => background(0)).not.toBe(closed);
});

test('each question is a button the keyboard opens', async ({ page }) => {
	const { frame } = await open(page, [accordion()]);
	const first = inSlot(frame, '[part="summary"]').first();
	await first.focus();
	await expect(first).toBeFocused();
	await page.keyboard.press('Enter');
	await expect.poll(() => openStates(frame)).toEqual([true, false, false]);
	await page.keyboard.press('Tab');
	await expect(inSlot(frame, '[part="summary"]').nth(1)).toBeFocused();
	await page.keyboard.press(' ');
	await expect.poll(() => openStates(frame)).toEqual([true, true, false]);
});

test('openFirst starts the first open without reporting, and allowMultiple false keeps one open', async ({
	page
}) => {
	const { frame } = await open(page, [accordion({ openFirst: true, allowMultiple: false })]);
	await expect.poll(() => openStates(frame)).toEqual([true, false, false]);
	await page.waitForTimeout(200);
	expect(await engagement(frame)).toBe('');
	await inSlot(frame, '[part="summary"]').nth(1).click();
	await expect.poll(() => openStates(frame)).toEqual([false, true, false]);
	await inSlot(frame, '[part="summary"]').nth(2).click();
	await expect.poll(() => openStates(frame)).toEqual([false, false, true]);
	await expect.poll(() => engagement(frame)).toBe('expanded;');
});

test('without a label there is no heading and no region', async ({ page }) => {
	const { frame } = await open(page, [
		{ ...accordion(), props: { items: accordion().props.items } }
	]);
	await expect(inSlot(frame, '[part="heading"]')).toHaveCount(0);
	await expect(inSlot(frame, 'section')).toHaveCount(0);
	await expect(inSlot(frame, '[part="summary"]')).toHaveText(titles);
});

test('with reduced motion nothing animates', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const { frame } = await open(page, [accordion()]);
	const durations = await inSlot(frame, '[part="item"]')
		.first()
		.evaluate((card) => [
			getComputedStyle(card).transitionDuration,
			getComputedStyle(card.querySelector('[part="marker"]')!).transitionDuration
		]);
	expect(durations).toEqual(['0s', '0s']);
});

test('the shipped runtime mounts it', async ({ page }) => {
	const { frame, unexpected } = await open(page, [accordion()], {
		runtime: await shippedRuntime()
	});
	await expect(inSlot(frame, '[part="summary"]')).toHaveText(titles);
	expect(unexpected).toEqual([]);
});
