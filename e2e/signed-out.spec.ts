import { expect, test } from '@playwright/test';

test('the home page offers sign-in and sign-up', async ({ page }) => {
	await page.goto('/');
	// Base UI's Button keeps the button role when it renders a link.
	await expect(page.getByRole('button', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in');
	await expect(page.getByRole('button', { name: 'Sign up' })).toHaveAttribute('href', '/sign-up');
});

for (const path of ['/inbox', '/discover', '/subscriptions', '/studio', '/admin']) {
	test(`${path} sends a signed-out visitor to sign in and back`, async ({ page }) => {
		await page.goto(path);
		await expect(page).toHaveURL(
			(url) =>
				url.pathname.startsWith('/sign-in') &&
				new URL(url.searchParams.get('redirect_url') ?? '', url).pathname === path
		);
	});
}
