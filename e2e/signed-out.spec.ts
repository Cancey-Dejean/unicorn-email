import { expect, test } from '@playwright/test';
import { frameSource, frameText } from './promotion-frame';

test('the home page offers sign-in and sign-up', async ({ page }) => {
	await page.goto('/');
	// Base UI's Button keeps the button role when it renders a link.
	await expect(page.getByRole('button', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in');
	await expect(page.getByRole('button', { name: 'Sign up' })).toHaveAttribute('href', '/sign-up');
});

for (const path of [
	'/inbox',
	'/subscriptions',
	'/guides',
	'/studio',
	'/activity',
	'/admin',
	'/moderation',
	'/users'
]) {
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
	// Not found stays in the brands shell, so Sign in is still there.
	await page.goto('/brands/no-such-brand');
	await expect(
		page.locator('[data-sidebar="sidebar"]').getByRole('link', { name: 'Sign in' })
	).toHaveAttribute('href', '/sign-in?redirect_url=%2Fbrands%2Fno-such-brand');
	await expect(page.getByRole('button', { name: 'See all brands' })).toHaveAttribute(
		'href',
		'/brands'
	);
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

// Brand pages (issue 167), on the seed: Northwind Coffee made its Guji email public. Every
// seeded brand has a public email now, so the empty state ("No public emails yet") is checked
// by public-pages.spec.ts on its own shop.
const guji = 'New harvest: Ethiopia Guji is back';

test('a visitor browses a brand and opens an email by its own link', async ({ page, browser }) => {
	await page.goto('/brands');
	await page.getByRole('link', { name: /Northwind Coffee/ }).click();
	await expect(page).toHaveURL('/brands/northwind-coffee');
	await expect(page.getByRole('heading', { name: 'Northwind Coffee', level: 1 })).toBeVisible();
	await expect(page.getByText('Followers also get subscribers-only emails')).toBeVisible();
	const emails = page.getByRole('list', { name: 'Public emails from Northwind Coffee' });
	// The brand's newest email is in the reading pane.
	const frame = page.locator(`iframe[title="Email from Northwind Coffee: ${guji}"]`);
	await expect(frame).toBeVisible();
	await frameSource(frame);
	await expect.poll(() => frameText(frame)).toContain('Guji');

	await emails.getByRole('link', { name: new RegExp(guji) }).click();
	await expect(page).toHaveURL(/\/brands\/northwind-coffee\/[^/]+$/);
	await expect(emails.locator('a[aria-current="page"]')).toContainText(guji);
	const link = page.url();

	// The link works on its own, signed out, with the email's title in the page's.
	const other = await (await browser.newContext()).newPage();
	await other.goto(link);
	await expect(other).toHaveTitle(`${guji} · Northwind Coffee · Unicorn Email`);
	await expect(other.locator(`iframe[title="Email from Northwind Coffee: ${guji}"]`)).toBeVisible();
	await other.context().close();
});

test('on a phone, a shared link opens on the email, with the way back to the brand', async ({
	page
}) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await page.goto('/brands/northwind-coffee');
	const emails = page.getByRole('list', { name: 'Public emails from Northwind Coffee' });
	await expect(emails).toBeVisible();
	// Next keeps a page you left mounted but hidden, so count only the frame on screen.
	const frame = page.locator('iframe').filter({ visible: true });
	await expect(frame).toHaveCount(0);

	await emails.getByRole('link', { name: new RegExp(guji) }).click();
	await expect(frame).toBeVisible();
	await expect(emails).toBeHidden();
	await page.getByRole('button', { name: 'Northwind Coffee', exact: true }).click();
	await expect(page).toHaveURL('/brands/northwind-coffee');
	await expect(emails).toBeVisible();
});

test('another brand’s email under this brand’s address is not found', async ({ page }) => {
	await page.goto('/brands/northwind-coffee');
	await page
		.getByRole('list', { name: 'Public emails from Northwind Coffee' })
		.getByRole('link', { name: new RegExp(guji) })
		.click();
	const id = page.url().split('/').pop()!;
	await page.goto(`/brands/lumen-running/${id}`);
	await expect(page.getByText(/could not be found/i)).toBeVisible();
});

// The privacy policy (issue 193): open to everyone, and sign-up points to it.
test('sign-up links to the privacy policy, which opens signed out', async ({ page }) => {
	await page.goto('/sign-up');
	await page.getByRole('link', { name: 'Privacy Policy' }).click();
	await expect(page).toHaveURL('/privacy');
	await expect(page.getByRole('heading', { level: 1, name: 'Privacy policy' })).toBeVisible();

	await page
		.getByRole('navigation', { name: 'On this page' })
		.getByRole('link', { name: 'Cookies' })
		.click();
	await expect(page).toHaveURL('/privacy#cookies');
	await expect(page.getByRole('heading', { level: 2, name: 'Cookies' })).toBeInViewport();
});
