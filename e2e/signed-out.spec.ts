import { expect, test } from '@playwright/test';

test('the home page offers sign-in and sign-up', async ({ page }) => {
	await page.goto('/');
	// Base UI's Button keeps the button role when it renders a link.
	await expect(page.getByRole('button', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in');
	await expect(page.getByRole('button', { name: 'Sign up' })).toHaveAttribute('href', '/sign-up');
});

for (const path of ['/inbox', '/subscriptions', '/studio', '/admin']) {
	test(`${path} sends a signed-out visitor to sign in and back`, async ({ page }) => {
		await page.goto(path);
		await expect(page).toHaveURL(
			(url) =>
				url.pathname.startsWith('/sign-in') &&
				new URL(url.searchParams.get('redirect_url') ?? '', url).pathname === path
		);
	});
}

// Public brand pages (issue 165): open to everyone, with Brands alone in the sidebar.
test('Brands opens signed out, with only Brands in the sidebar and the ways in', async ({
	page
}) => {
	await page.goto('/brands');
	await expect(page).toHaveURL('/brands');
	await expect(page.getByRole('heading', { name: 'Brands', level: 1 })).toBeVisible();
	await expect(page.getByRole('searchbox', { name: 'Search brands' })).toBeVisible();
	const sidebar = page.locator('[data-sidebar="sidebar"]');
	await expect(sidebar.getByRole('link', { name: 'Brands' })).toBeVisible();
	for (const name of ['Inbox', 'Subscriptions', 'Studio', 'Admin']) {
		await expect(sidebar.getByRole('link', { name })).toHaveCount(0);
	}
	await expect(sidebar.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
		'href',
		'/sign-in?redirect_url=%2Fbrands'
	);
	await expect(sidebar.getByRole('link', { name: 'Sign up' })).toHaveAttribute(
		'href',
		'/sign-up?redirect_url=%2Fbrands'
	);
});

test('/discover redirects to Brands, signed out too', async ({ page }) => {
	await page.goto('/discover');
	await expect(page).toHaveURL('/brands');
});

for (const path of ['/brands/no-such-brand', '/brands/no-such-brand/no-such-email']) {
	test(`${path} stays put signed out and says it isn’t there`, async ({ page }) => {
		await page.goto(path);
		await expect(page).toHaveURL(path);
		await expect(page.getByText(/could not be found/i)).toBeVisible();
	});
}

test('signing in from a brand page comes back to it', async ({ page }) => {
	await page.goto('/brands/no-such-brand');
	await expect(
		page.locator('[data-sidebar="sidebar"]').getByRole('link', { name: 'Sign in' })
	).toHaveAttribute('href', '/sign-in?redirect_url=%2Fbrands%2Fno-such-brand');
});

test('a visitor’s Sign up to follow asks them to make an account, then comes back', async ({
	page
}) => {
	await page.goto('/brands');
	await page.getByRole('button', { name: 'Sign up to follow Alder & Oak' }).click();
	const prompt = page.getByRole('dialog', { name: 'Follow Alder & Oak' });
	await expect(prompt.getByRole('button', { name: 'Sign up and follow' })).toHaveAttribute(
		'href',
		'/sign-up?redirect_url=%2Fbrands%3Ffollow%3Dalder-oak'
	);
	await expect(prompt.getByRole('button', { name: 'I have an account: sign in' })).toHaveAttribute(
		'href',
		'/sign-in?redirect_url=%2Fbrands%3Ffollow%3Dalder-oak'
	);
});
