import { clerk } from '@clerk/testing/playwright';
import { expect, test, type Page } from '@playwright/test';
import { seedPeople, type SeedPerson } from '../convex/lib/seedData';
import { paneFrameWidth } from '../lib/preview-width';
import { frameSource, frameText } from './promotion-frame';

// The subscriber inbox on the seeded data (issue 38). Uses promotions the seed delivers already
// read, and puts back anything it toggles, so repeated runs leave the seeded inbox as it was.

const stride = { title: 'Meet the Stride 4', publisher: 'Lumen Running' };
const strideFrame = `Promotion from ${stride.publisher}: ${stride.title}`;

async function signIn(page: Page, person: SeedPerson) {
	// Clerk has to load on a public page before it can sign in.
	await page.goto('/');
	await clerk.signIn({ page, emailAddress: seedPeople[person].email });
}

/** The row's open button, which also takes focus back when a reader closes. */
const row = (page: Page, title: string) =>
	page.locator('[data-row-open]').filter({ hasText: title, visible: true });

const listViewport = (page: Page) =>
	page.locator('[data-slot="scroll-area-viewport"]').filter({ visible: true }).first();

/** Next keeps a page you left mounted but hidden, so match only what is on screen. */
const shown = <T extends ReturnType<Page['locator']>>(locator: T) =>
	locator.filter({ visible: true });

test('the pane and the immersive reader show the same revision, and Back returns to the row', async ({
	page
}) => {
	await signIn(page, 'subscriberOne');
	await page.goto('/inbox');

	await row(page, stride.title).click();
	await expect(page).toHaveURL(/\/inbox\/[^/?]+$/);
	const pane = page.getByRole('dialog');
	const paneFrame = pane.locator(`iframe[title="${strideFrame}"]`);
	await expect(paneFrame).toBeVisible();
	const paneDocument = await frameSource(paneFrame);
	await expect.poll(() => frameText(paneFrame)).toContain('Stride');
	// The studio's Pane preset (issue 45) previews at exactly this width.
	expect(await paneFrame.evaluate((frame) => frame.clientWidth)).toBe(paneFrameWidth);

	await pane.getByRole('button', { name: 'Expand' }).click();
	await expect(page).toHaveURL(/\/inbox\/[^/?]+\/expand$/);
	const immersive = shown(page.locator(`iframe[title="${strideFrame}"]`));
	await expect(immersive).toBeVisible();
	expect(await frameSource(immersive)).toBe(paneDocument);

	await page.getByRole('button', { name: 'Back to Inbox' }).click();
	await expect(page).toHaveURL('/inbox');
	await expect(row(page, stride.title)).toBeFocused();
});

test('the folder and the list position survive a trip to the reader', async ({ page }) => {
	// Short enough that the seeded inbox scrolls.
	await page.setViewportSize({ width: 1280, height: 340 });
	await signIn(page, 'subscriberOne');
	await page.goto('/inbox?folder=inbox');
	await expect(row(page, stride.title)).toBeVisible();

	// Scrolled to the row that opens, not the end: the inbox may hold more than the seed gave it,
	// and clicking a row out of view would scroll the list again.
	const viewport = listViewport(page);
	const last = 'Pack list: three days on the coast trail';
	await row(page, last).evaluate((element) => element.scrollIntoView({ block: 'center' }));
	const scrolled = await viewport.evaluate((element) => element.scrollTop);
	expect(scrolled).toBeGreaterThan(0);

	await row(page, last).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Expand' }).click();
	await expect(page).toHaveURL(/\/expand$/);
	await page.getByRole('button', { name: 'Back to Inbox' }).click();

	await expect(row(page, last)).toBeFocused();
	expect(await viewport.evaluate((element) => element.scrollTop)).toBe(scrolled);
});

test('closing the pane keeps the folder and returns focus to the row', async ({ page }) => {
	await signIn(page, 'subscriberOne');
	await page.goto('/inbox?folder=archive');
	await expect(page.getByRole('tab', { name: /Archive/, selected: true })).toBeVisible();

	await row(page, 'Studio seconds sale opens Friday').click();
	await expect(page).toHaveURL(/\/inbox\/[^/?]+\?folder=archive$/);
	// The address changes first; Escape does nothing until the pane has opened.
	await expect(
		page.getByRole('dialog', { name: 'Studio seconds sale opens Friday' })
	).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page).toHaveURL('/inbox?folder=archive');
	await expect(page.getByRole('tab', { name: /Archive/, selected: true })).toBeVisible();
	await expect(row(page, 'Studio seconds sale opens Friday')).toBeFocused();
});

test('a favorite set in the reader survives reload', async ({ page }) => {
	await signIn(page, 'subscriberOne');
	await page.goto('/inbox');
	await row(page, stride.title).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Expand' }).click();
	await expect(page).toHaveURL(/\/expand$/);

	const favorite = page.getByRole('banner').getByRole('button', { name: /^Favorite/ });
	await expect(favorite).toHaveAttribute('aria-pressed', 'false');
	await favorite.click();
	await expect(favorite).toHaveAttribute('aria-pressed', 'true');

	await page.reload();
	await expect(favorite).toHaveAttribute('aria-pressed', 'true');
	await favorite.click();
	await expect(favorite).toHaveAttribute('aria-pressed', 'false');
});

test('another subscriber’s delivery is not found', async ({ page, browser }) => {
	// Riley (subscriber two) opens one of theirs, to learn its ID.
	const other = await browser.newPage();
	await signIn(other, 'subscriberTwo');
	await other.goto('/inbox?folder=archive');
	await row(other, 'New harvest: Ethiopia Guji is back').click();
	await expect(other).toHaveURL(/\/inbox\/[^/?]+/);
	const theirs = new URL(other.url()).pathname.split('/')[2];
	await other.close();

	await signIn(page, 'subscriberOne');
	for (const path of [
		`/inbox/${theirs}/expand`,
		`/inbox/${theirs}`,
		'/inbox/not-a-delivery/expand'
	]) {
		await page.goto(path);
		await expect(
			shown(page.getByRole('alert').getByText('This promotion is no longer available'))
		).toBeVisible();
		await expect(shown(page.locator('iframe'))).toHaveCount(0);
	}
});

test('there is no compose, reply or forward anywhere in the inbox', async ({ page }) => {
	await signIn(page, 'subscriberOne');
	const forbidden = /compose|reply|forward|new message/i;

	await page.goto('/inbox');
	await expect(row(page, stride.title)).toBeVisible();
	await expect(page.getByRole('button', { name: forbidden })).toHaveCount(0);
	await expect(page.getByRole('link', { name: forbidden })).toHaveCount(0);

	await row(page, stride.title).click();
	await expect(page.getByRole('dialog')).toBeVisible();
	await expect(page.getByRole('button', { name: forbidden })).toHaveCount(0);

	await page.getByRole('dialog').getByRole('button', { name: 'Expand' }).click();
	await expect(page).toHaveURL(/\/expand$/);
	await expect(page.getByRole('button', { name: forbidden })).toHaveCount(0);
	await expect(page.getByRole('link', { name: forbidden })).toHaveCount(0);
});
