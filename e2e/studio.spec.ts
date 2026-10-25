import { clerk } from '@clerk/testing/playwright';
import { expect, test, type Page } from '@playwright/test';
import { seedPeople, type SeedPerson } from '../convex/lib/seedData';

// The studio lists (issue 140) and the editor they open (issue 42), on the seeded drafts. Every
// edit is undone before the test ends, so the seeded draft keeps its content.

const walnut = 'New: walnut side table';
const autumn = 'The Autumn Table: 20% off solid oak dining';

async function signIn(page: Page, person: SeedPerson) {
	// Clerk has to load on a public page before it can sign in.
	await page.goto('/');
	await clerk.signIn({ page, emailAddress: seedPeople[person].email });
}

const html = (page: Page) => page.getByRole('textbox', { name: 'Promotion HTML' });
const css = (page: Page) => page.getByRole('textbox', { name: 'Promotion CSS' });
const saveStatus = (page: Page) => page.locator('header output');

/** Opens the seeded walnut draft from the dashboard. */
async function openWalnut(page: Page) {
	await page.goto('/studio');
	await page.getByRole('link', { name: `Edit ${walnut}` }).click();
	await expect(page).toHaveURL(/\/studio\/templates\/[^/]+$/);
	await expect(page.getByRole('heading', { name: walnut })).toBeAttached();
	await expect(saveStatus(page)).toHaveText('Saved');
}

test('the studio lists show only this publisher, and Edit opens the draft', async ({ page }) => {
	await signIn(page, 'alderOakDesigner');
	await page.goto('/studio');
	await expect(page.getByText('Pick up where you left off')).toBeVisible();
	await expect(page.getByText(walnut)).toBeVisible();

	const nav = page.getByRole('navigation', { name: 'Studio' });
	await nav.getByRole('link', { name: 'Promotions' }).click();
	await expect(page.getByRole('row').filter({ hasText: autumn })).toContainText('Published');
	await expect(page.getByRole('row').filter({ hasText: walnut })).toContainText('Draft');
	await expect(page.getByText('Holiday blend preorder')).toHaveCount(0);

	await nav.getByRole('link', { name: 'Templates' }).click();
	await expect(page.getByText('Seasonal collection')).toBeVisible();
	await expect(page.getByText('Single origin release')).toHaveCount(0);

	await openWalnut(page);
	await page.getByRole('link', { name: 'Back to the studio' }).click();
	await expect(page).toHaveURL(/\/studio$/);
});

test('an edit autosaves and survives reload; Back saves it first', async ({ page }) => {
	await signIn(page, 'alderOakDesigner');
	await openWalnut(page);

	await html(page).click();
	await page.keyboard.press('ControlOrMeta+Home');
	await page.keyboard.insertText('<!-- e2e -->');
	await expect(saveStatus(page)).toHaveText('Saved', { timeout: 10_000 });
	await page.reload();
	await expect(html(page)).toContainText('<!-- e2e -->');

	// Undo it, and leave straight away: Back saves before it goes.
	await html(page).click();
	await page.keyboard.press('ControlOrMeta+Home');
	for (let i = 0; i < '<!-- e2e -->'.length; i++) await page.keyboard.press('Delete');
	await page.getByRole('link', { name: 'Back to the studio' }).click();
	await expect(page).toHaveURL(/\/studio$/);
	await openWalnut(page);
	await expect(html(page)).not.toContainText('<!-- e2e -->');
});

test('the editor is keyboard operable and refuses oversized input with a message', async ({
	page
}) => {
	await signIn(page, 'alderOakDesigner');
	await openWalnut(page);

	// Tab moves focus out of the code rather than being trapped in it.
	await html(page).focus();
	await page.keyboard.press('Tab');
	await expect(html(page)).not.toBeFocused();

	// The file tabs and the view toggles work from the keyboard.
	await page.getByRole('tab', { name: 'HTML' }).focus();
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('Enter');
	await expect(page.getByRole('tab', { name: 'CSS' })).toHaveAttribute('aria-selected', 'true');
	await expect(css(page)).toBeVisible();

	// A paste that would pass 200,000 characters is refused whole, with the reason.
	// CodeMirror renders only what is in view, so compare the size the panel reports.
	const size = page.getByText(/k \/ 200k/);
	const before = await size.textContent();
	await css(page).evaluate((element) => {
		const data = new DataTransfer();
		data.setData('text/plain', 'x'.repeat(210_000));
		element.dispatchEvent(
			new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })
		);
	});
	await expect(
		page.getByRole('alert').filter({ hasText: 'That change wasn’t made' })
	).toContainText('the limit is 200,000');
	await expect(size).toHaveText(before!);
	await expect(saveStatus(page)).toHaveText('Saved');

	// An unclosed CSS block isn't saved, and says why.
	await css(page).click();
	await page.keyboard.press('ControlOrMeta+End');
	await page.keyboard.insertText('\n.e2e {');
	await expect(page.getByText('Not saved: the CSS has an error')).toBeVisible();
	for (let i = 0; i < '\n.e2e {'.length; i++) await page.keyboard.press('Backspace');
	await expect(saveStatus(page)).toHaveText('Saved', { timeout: 10_000 });
});

test("another publisher's designer can't open the draft", async ({ page }) => {
	await signIn(page, 'alderOakDesigner');
	await openWalnut(page);
	const url = page.url();
	await page.context().clearCookies();

	await signIn(page, 'northwindDesigner');
	await page.goto(url);
	await expect(page.getByText('This template isn’t available')).toBeVisible();
});
