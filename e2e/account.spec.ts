import { readFile } from 'node:fs/promises';
import { clerk } from '@clerk/testing/playwright';
import { expect, test, type Page } from '@playwright/test';
import { seedPeople } from '../convex/lib/seedData';

// Account (issue 57). Reading and refusing use seeded people and change nothing. Deleting uses a
// Clerk user made for the test, so no seeded person is ever at risk.

const clerkApi = (path: string, init?: RequestInit) =>
	fetch(`https://api.clerk.com/v1${path}`, {
		...init,
		headers: {
			Authorization: `Bearer ${process.env.CLERK_SECRET_KEY}`,
			'Content-Type': 'application/json'
		}
	});

async function signIn(page: Page, email: string) {
	// Clerk has to load on a public page before it can sign in.
	await page.goto('/brands');
	await clerk.signIn({ page, emailAddress: email });
}

test('Account is in the user menu, and Download gives the person’s own data', async ({ page }) => {
	const { email } = seedPeople.subscriberOne;
	await signIn(page, email);
	await page.goto('/inbox');
	await page.getByRole('button', { name: /Jordan Lee/ }).click();
	await page.getByRole('menuitem', { name: 'Account' }).click();
	await expect(page).toHaveURL('/account');

	const [download] = await Promise.all([
		page.waitForEvent('download'),
		page.getByRole('button', { name: 'Download' }).click()
	]);
	expect(download.suggestedFilename()).toBe('email-mark-data.json');
	const data = JSON.parse(await readFile(await download.path(), 'utf8'));
	expect(data.profile.email).toBe(email);
	expect(data.follows.length).toBeGreaterThan(0);
	expect(data.inbox.length).toBeGreaterThan(0);
});

test('the only owner of a publisher can’t delete their account', async ({ page }) => {
	await signIn(page, seedPeople.alderOakDesigner.email);
	await page.goto('/account');
	await page.getByRole('button', { name: 'Delete account' }).click();
	const dialog = page.getByRole('dialog', { name: 'You can’t delete your account yet' });
	await expect(dialog).toContainText('You’re the only owner of Alder & Oak');
	await expect(dialog.getByRole('button', { name: 'Delete account' })).toHaveCount(0);
	// First: the footer's, before the corner's X.
	await dialog.getByRole('button', { name: 'Close' }).first().click();
	await expect(dialog).toBeHidden();
});

test('deleting takes the word, then the account is gone and signed out', async ({ page }) => {
	const email = `delete-${Date.now()}+clerk_test@example.com`;
	const created = await clerkApi('/users', {
		method: 'POST',
		body: JSON.stringify({ email_address: [email], skip_password_requirement: true })
	});
	expect(created.ok).toBe(true);
	const { id } = (await created.json()) as { id: string };
	try {
		await signIn(page, email);
		await page.goto('/account');
		await page.getByRole('button', { name: 'Delete account' }).click();
		const dialog = page.getByRole('dialog', { name: 'Delete your account?' });
		const confirm = dialog.getByRole('button', { name: 'Delete account' });
		await expect(confirm).toBeDisabled();
		await dialog.getByLabel('Type DELETE to confirm').fill('DELETE');
		await confirm.click();

		await expect(page).toHaveURL('/account-deleted');
		await expect(page.getByRole('heading', { name: 'Your account is deleted' })).toBeVisible();
		expect((await clerkApi(`/users/${id}`)).status).toBe(404);

		await page.goto('/account');
		await expect(page).toHaveURL(/\/sign-in/);
	} finally {
		await clerkApi(`/users/${id}`, { method: 'DELETE' });
	}
});
