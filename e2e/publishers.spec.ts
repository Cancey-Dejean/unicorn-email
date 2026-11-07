import { clerk } from '@clerk/testing/playwright';
import { expect, test, type Page } from '@playwright/test';
import { seedPeople } from '../convex/lib/seedData';

// Subscriptions and Brands (formerly Discover) on the seeded data (issue 135), as subscriber two, who follows
// Alder & Oak and Northwind Coffee and unfollowed Tidewater Outdoors. Each test puts back what
// it changes, so repeated runs leave the seeded follows as they were.

async function signIn(page: Page) {
	// Clerk has to load on a public page before it can sign in.
	await page.goto('/');
	await clerk.signIn({ page, emailAddress: seedPeople.subscriberTwo.email });
}

/** Next keeps a page you left mounted but hidden, so match only what is on screen. */
const shown = <T extends ReturnType<Page['locator']>>(locator: T) =>
	locator.filter({ visible: true });

/** Flips a publisher's switch on Subscriptions and confirms in the dialog. */
async function toggle(page: Page, name: string, action: 'Follow' | 'Unfollow') {
	await page.getByRole('switch', { name: `Follow ${name}` }).click();
	const dialog = page.getByRole('dialog', { name: `${action} ${name}?` });
	await expect(dialog).toBeVisible();
	await dialog.getByRole('button', { name: action }).click();
	await expect(dialog).toBeHidden();
}

test('unfollowing in Subscriptions asks first and keeps what was received', async ({ page }) => {
	await signIn(page);
	await page.goto('/inbox');
	await page.getByRole('link', { name: 'Subscriptions' }).click();
	await expect(page).toHaveURL('/subscriptions');

	const northwind = page.getByRole('switch', { name: 'Follow Northwind Coffee' });
	await expect(northwind).toBeVisible();
	// A run stopped partway (before the finally below existed) left Northwind unfollowed on the
	// shared dev deployment: follow it again so this run starts from the seeded state.
	if ((await northwind.getAttribute('aria-checked')) === 'false') {
		await toggle(page, 'Northwind Coffee', 'Follow');
	}
	await expect(northwind).toBeChecked();
	// An unfollowed publisher whose promotion is still in the inbox is listed, switched off.
	await expect(page.getByRole('switch', { name: 'Follow Tidewater Outdoors' })).not.toBeChecked();

	// Cancelling changes nothing.
	await northwind.click();
	await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
	await expect(northwind).toBeChecked();

	let unfollowed = false;
	try {
		await toggle(page, 'Northwind Coffee', 'Unfollow');
		unfollowed = true;
		await expect(northwind).not.toBeChecked();

		await page.goto('/inbox?folder=archive');
		// A fresh load of the inbox has taken more than 5 seconds in CI.
		await expect(
			shown(page.locator('[data-row-open]')).filter({
				hasText: 'New harvest: Ethiopia Guji is back'
			})
		).toBeVisible({ timeout: 15_000 });
	} finally {
		// Follow Northwind again however far the test got, so the seeded follows stay as they were.
		if (unfollowed) {
			await page.goto('/subscriptions');
			await toggle(page, 'Northwind Coffee', 'Follow');
			await expect(northwind).toBeChecked();
		}
	}
});

test('following in Brands states the consent and moves the publisher to Subscriptions', async ({
	page
}) => {
	await signIn(page);
	await page.goto('/inbox');
	await page.getByRole('link', { name: 'Brands' }).click();
	await expect(page).toHaveURL('/brands');

	await page.getByRole('button', { name: 'Sport', exact: true }).click();
	const lumen = page.getByRole('button', { name: 'Follow Lumen Running' });
	await expect(lumen).toBeVisible();
	await expect(page.getByRole('button', { name: 'Follow Kiln Ceramics' })).toBeHidden();

	await lumen.click();
	const dialog = page.getByRole('dialog', { name: 'Follow Lumen Running?' });
	await expect(dialog).toContainText('We record when you followed.');
	await dialog.getByRole('button', { name: 'Follow' }).click();
	await expect(lumen).toBeHidden();
	await expect(
		page.getByRole('button', { name: 'Following Lumen Running', pressed: true })
	).toBeVisible();

	await page.goto('/subscriptions');
	await expect(page.getByRole('switch', { name: 'Follow Lumen Running' })).toBeChecked();
	await toggle(page, 'Lumen Running', 'Unfollow');
	// Nothing from Lumen Running reached this inbox, so it leaves Subscriptions altogether.
	await expect(page.getByRole('switch', { name: 'Follow Lumen Running' })).toHaveCount(0);
});

test('a signed-in person gets Follow even when the server’s render says signed out', async ({
	page,
	playwright
}) => {
	await signIn(page);
	// CI once saw Clerk's middleware answer one such request as signed out, with valid cookies.
	const noCookies = await playwright.request.newContext();
	await page.route(
		(url) => url.pathname === '/brands' && url.searchParams.has('_rsc'),
		async (route) => {
			const { cookie: _, ...headers } = route.request().headers();
			await route.fulfill({ response: await noCookies.fetch(route.request(), { headers }) });
		}
	);
	const answered = page.waitForResponse(
		(response) =>
			new URL(response.url()).pathname === '/brands' &&
			response.headers()['x-clerk-auth-status'] === 'signed-out'
	);
	await page.goto('/inbox');
	await page.getByRole('link', { name: 'Brands' }).click();
	await answered;

	await page.getByRole('searchbox', { name: 'Search brands' }).fill('lumen');
	await page.getByRole('button', { name: 'Follow Lumen Running' }).click();
	const dialog = page.getByRole('dialog', { name: 'Follow Lumen Running?' });
	await expect(dialog).toContainText('We record when you followed.');
	await dialog.getByRole('button', { name: 'Cancel' }).click();
	await expect(dialog).toBeHidden();
	await noCookies.dispose();
});

test('search in Brands finds brands by name, description or category', async ({ page }) => {
	await signIn(page);
	await page.goto('/brands');
	const search = page.getByRole('searchbox', { name: 'Search brands' });
	await search.fill('lumen');
	await expect(page.getByRole('link', { name: /Lumen Running/ })).toBeVisible();
	await expect(page.getByRole('link', { name: /Kiln Ceramics/ })).toHaveCount(0);

	await search.fill('no brand is called this');
	await expect(page.getByText('No brands match “no brand is called this”')).toBeVisible();
	await page.getByRole('button', { name: 'Show all brands' }).click();
	await expect(search).toHaveValue('');
	await expect(page.getByRole('link', { name: /Kiln Ceramics/ })).toBeVisible();
});
