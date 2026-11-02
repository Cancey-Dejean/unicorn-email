import { readFile } from 'node:fs/promises';
import { clerk } from '@clerk/testing/playwright';
import { expect, test, type Page } from '@playwright/test';
import { seedPeople } from '../convex/lib/seedData';

// Account (issue 57) and applying (issue 185). Reading and refusing use seeded people and change nothing. Deleting uses a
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
	expect(download.suggestedFilename()).toBe('unicorn-email-data.json');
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

test('a new person applies to publish; an admin sees it; deleting removes it', async ({
	page,
	browser
}) => {
	test.setTimeout(90_000);
	const stamp = Date.now();
	const email = `apply-${stamp}+clerk_test@example.com`;
	const name = `E2E Applicant ${stamp}`;
	const created = await clerkApi('/users', {
		method: 'POST',
		body: JSON.stringify({ email_address: [email], skip_password_requirement: true })
	});
	expect(created.ok).toBe(true);
	const { id } = (await created.json()) as { id: string };
	try {
		await signIn(page, email);
		await page.goto('/welcome');
		await expect(page.getByText('Step 1 of 2')).toBeVisible();
		const go = page.getByRole('button', { name: 'Continue' });
		await expect(go).toBeDisabled();
		await page.getByRole('button', { name: /Publish promotions/ }).click();
		await go.click();

		await expect(page.getByRole('heading', { name: 'Apply to publish' })).toBeFocused();
		const send = page.getByRole('button', { name: 'Send application' });
		await expect(send).toBeDisabled();
		await page.getByLabel('Publisher name').fill(name);
		await page.getByLabel('Category').click();
		await page.getByRole('option', { name: 'Books' }).click();
		await page.getByLabel('What will you publish?').fill('A test application; it removes itself.');
		await send.click();

		await expect(page.getByRole('heading', { name: 'Application sent' })).toBeFocused();
		await expect(page.getByText(`We review ${name} and tell you here.`)).toBeVisible();

		// The studio stays shut, and Account says where it stands.
		await page.goto('/studio');
		await expect(page).not.toHaveURL(/\/studio/);
		await page.goto('/account');
		await expect(page.getByText(`${name} is waiting for review.`)).toBeVisible();

		// An admin sees it waiting, with Decline, and backs out of the dialog.
		const adminContext = await browser.newContext();
		const admin = await adminContext.newPage();
		await signIn(admin, seedPeople.admin.email);
		await admin.goto('/admin');
		await admin.getByRole('button', { name: new RegExp(name) }).click();
		await admin.getByRole('button', { name: 'Decline', exact: true }).click();
		const decline = admin.getByRole('dialog', { name: `Decline ${name}?` });
		await expect(decline).toContainText('They see the reason you choose, not your note');
		await decline.getByRole('button', { name: 'Cancel' }).click();
		await expect(decline).toBeHidden();

		// Deleting the account takes the application with it, so nothing is left on shared dev.
		await page.getByRole('button', { name: 'Delete account' }).click();
		const dialog = page.getByRole('dialog', { name: 'Delete your account?' });
		await dialog.getByLabel('Type DELETE to confirm').fill('DELETE');
		await dialog.getByRole('button', { name: 'Delete account' }).click();
		await expect(page).toHaveURL('/account-deleted');
		await expect(admin.getByRole('button', { name: new RegExp(name) })).toHaveCount(0);
		await adminContext.close();
	} finally {
		await clerkApi(`/users/${id}`, { method: 'DELETE' });
	}
});
