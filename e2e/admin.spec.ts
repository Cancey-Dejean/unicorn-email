import { clerk } from '@clerk/testing/playwright';
import { expect, test, type Page } from '@playwright/test';
import { adminTestPublisher, seedApplications, seedPeople } from '../convex/lib/seedData';

// The admin's Publishers page (issue 53), as the seeded SuperAdmin. It only looks at the seeded
// applications, since approving one can't be undone, and suspends and reinstates the admin
// test's own publisher, which nobody follows. A run cut short can leave it suspended, so the
// test reinstates it first when it finds it that way.

const shop = adminTestPublisher.name;

async function signIn(page: Page) {
	// Clerk has to load on a public page before it can sign in.
	await page.goto('/');
	await clerk.signIn({ page, emailAddress: seedPeople.admin.email });
	await page.goto('/admin');
	await expect(page.getByRole('heading', { level: 1, name: 'Publishers' })).toBeVisible();
}

const list = (page: Page) => page.getByRole('navigation', { name: 'Publishers' });

/** Opens the admin test's publisher, reinstated if a cut-short run left it suspended. */
async function openShop(page: Page) {
	await list(page).getByRole('button', { name: shop }).click();
	await expect(page.getByRole('heading', { level: 2, name: shop })).toBeVisible();
	const reinstate = page.getByRole('button', { name: 'Reinstate' });
	const suspend = page.getByRole('button', { name: 'Suspend', exact: true });
	await expect(reinstate.or(suspend)).toBeVisible();
	if (await reinstate.isVisible()) await reinstate.click();
	await expect(suspend).toBeVisible();
}

test('applications wait at the top of the list', async ({ page }) => {
	await signIn(page);
	const waiting = list(page).getByRole('heading', { name: 'Waiting for approval' });
	await expect(waiting).toBeVisible();
	// Seeded applications nobody has approved yet are listed under it, before everyone else.
	const names = await list(page).getByRole('button').allTextContents();
	const firstApproved = names.indexOf('Alder & Oak');
	for (const { name } of seedApplications) {
		const index = names.indexOf(name);
		if (index !== -1) expect(index).toBeLessThan(firstApproved);
	}
});

test('suspending asks for a reason and is logged; reinstating puts it back', async ({ page }) => {
	await signIn(page);
	await openShop(page);

	await page.getByRole('button', { name: 'Suspend', exact: true }).click();
	const dialog = page.getByRole('dialog', { name: `Suspend ${shop}?` });
	await expect(dialog).toBeVisible();
	const confirm = dialog.getByRole('button', { name: 'Suspend publisher' });
	await expect(confirm).toBeDisabled();
	// "Other" needs a note as well.
	await dialog.getByRole('combobox', { name: 'Reason' }).click();
	await page.getByRole('option', { name: 'Other' }).click();
	await expect(confirm).toBeDisabled();
	await dialog.getByRole('textbox', { name: /Note/ }).fill('Checked by the admin e2e test');
	await expect(confirm).toBeEnabled();
	await confirm.click();
	await expect(dialog).toBeHidden();

	try {
		await expect(page.getByText('Suspended', { exact: true })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Reinstate' })).toBeFocused();
		const history = page.getByRole('region', { name: 'History' });
		await expect(history.getByRole('listitem').first()).toContainText(
			`Morgan Reyes suspended ${shop}`
		);
		await expect(history.getByRole('listitem').first()).toContainText(
			'Other · Checked by the admin e2e test'
		);
	} finally {
		await page.getByRole('button', { name: 'Reinstate' }).click();
	}
	await expect(page.getByText('Approved', { exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Suspend', exact: true })).toBeFocused();
	await expect(
		page.getByRole('region', { name: 'History' }).getByRole('listitem').first()
	).toContainText(`Morgan Reyes reinstated ${shop}`);
});
