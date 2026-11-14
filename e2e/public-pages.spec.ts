import AxeBuilder from '@axe-core/playwright';
import { clerk } from '@clerk/testing/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { seedPeople, seedPublishers, type SeedPerson } from '../convex/lib/seedData';
import { frameSource } from './promotion-frame';

// Public brand pages (issue 168): what a signed-out visitor can reach, and that it goes away
// when it should. It runs on the public pages test's own shop and designer from the seed,
// which nobody follows: "Public pages check" is made public and back, and taken down and
// restored; "Followers only check" never is. It publishes nothing. A run cut short can leave the
// check public or taken down, or the shop suspended, so it puts them back first and at the end.

const shop = seedPublishers.find((p) => p.slug === 'public-pages-test-shop')!;
const checked = 'Public pages check';
const neverPublic = 'Followers only check';
const brandPath = `/brands/${shop.slug}`;

async function signedIn(browser: Browser, person: SeedPerson): Promise<Page> {
	const page = await (await browser.newContext()).newPage();
	// Clerk has to load on a public page before it can sign in.
	await page.goto('/');
	await clerk.signIn({ page, emailAddress: seedPeople[person].email });
	return page;
}

async function signedOut(browser: Browser): Promise<Page> {
	return await (await browser.newContext()).newPage();
}

/** Sets who can see the check from the designer's Promotions. */
async function setVisibility(designer: Page, to: 'Public' | 'Subscribers only') {
	await designer.goto('/studio/promotions');
	const row = designer.getByRole('row').filter({ hasText: checked });
	// The title has "Public" in it, so read the Who can see it cell alone.
	const who = (value: string | RegExp) => row.getByRole('cell', { name: value, exact: true });
	await expect(who(/^(Public|Subscribers only)$/)).toBeVisible();
	if (await who(to).isVisible()) return;
	await row.getByRole('button', { name: `Actions for ${checked}` }).click();
	if (to === 'Public') {
		await designer.getByRole('menuitem', { name: 'Make public…' }).click();
		const ask = designer.getByRole('dialog', { name: `Make “${checked}” public?` });
		await ask.getByRole('button', { name: 'Make public' }).click();
		await expect(ask).toBeHidden();
	} else {
		await designer.getByRole('menuitem', { name: 'Make subscribers only' }).click();
	}
	await expect(who(to)).toBeVisible();
}

/** Opens the shop in the admin's Publishers. */
async function openShop(admin: Page) {
	await admin.goto('/admin');
	await admin
		.getByRole('navigation', { name: 'Publishers' })
		.getByRole('button', { name: shop.name })
		.click();
	await expect(admin.getByRole('heading', { level: 2, name: shop.name })).toBeVisible();
}

async function suspend(admin: Page) {
	await openShop(admin);
	await admin.getByRole('button', { name: 'Suspend', exact: true }).click();
	const dialog = admin.getByRole('dialog', { name: `Suspend ${shop.name}?` });
	await dialog.getByRole('combobox', { name: 'Reason' }).click();
	await admin.getByRole('option', { name: 'Other' }).click();
	await dialog.getByRole('textbox', { name: /Note/ }).fill('Checked by the public pages e2e test');
	await dialog.getByRole('button', { name: 'Suspend publisher' }).click();
	await expect(admin.getByText('Suspended', { exact: true })).toBeVisible();
}

/** Reinstates the shop if a run left it suspended. */
async function reinstate(admin: Page) {
	await openShop(admin);
	const button = admin.getByRole('button', { name: 'Reinstate' });
	const suspendButton = admin.getByRole('button', { name: 'Suspend', exact: true });
	await expect(button.or(suspendButton)).toBeVisible();
	if (await button.isVisible()) await button.click();
	await expect(suspendButton).toBeVisible();
}

/** The check's row in the shop's Promotions, in the admin. */
const checkRow = (admin: Page) =>
	admin
		.getByRole('region', { name: 'Promotions' })
		.getByRole('listitem')
		.filter({ hasText: checked });

async function takeDown(admin: Page) {
	await openShop(admin);
	await checkRow(admin)
		.getByRole('button', { name: `Take down ${checked}` })
		.click();
	const dialog = admin.getByRole('dialog', { name: `Take down “${checked}”?` });
	const confirm = dialog.getByRole('button', { name: 'Take down', exact: true });
	await expect(confirm).toBeDisabled();
	await dialog.getByRole('combobox', { name: 'Reason' }).click();
	await admin.getByRole('option', { name: 'Spam or misleading' }).click();
	await confirm.click();
	await expect(dialog).toBeHidden();
	await expect(checkRow(admin)).toContainText('Taken down');
}

/** Restores the check if a run left it taken down, or says it is live. */
async function restoreCheck(admin: Page) {
	await openShop(admin);
	const restore = checkRow(admin).getByRole('button', { name: `Restore ${checked}` });
	const down = checkRow(admin).getByRole('button', { name: `Take down ${checked}` });
	await expect(restore.or(down)).toBeVisible();
	if (await restore.isVisible()) await restore.click();
	await expect(down).toBeVisible();
}

/** Next keeps a page you left mounted but hidden, so match only what is on screen. */
const shown = <T extends ReturnType<Page['locator']>>(locator: T) =>
	locator.filter({ visible: true });

const notFound = (page: Page) => expect(page.getByText(/could not be found/i)).toBeVisible();

test('only public content reaches a visitor, and it leaves when it should', async ({ browser }) => {
	test.setTimeout(180_000);
	const designer = await signedIn(browser, 'publicPagesDesigner');
	const admin = await signedIn(browser, 'admin');
	const visitor = await signedOut(browser);

	try {
		await reinstate(admin);
		await restoreCheck(admin);
		await setVisibility(designer, 'Subscribers only');
		await visitor.goto(brandPath);
		await expect(visitor.getByText('No public emails yet')).toBeVisible();

		// Made public, it shows on the brand page and at its own address.
		await setVisibility(designer, 'Public');
		await visitor.goto(brandPath);
		const emails = visitor.getByRole('list', { name: `Public emails from ${shop.name}` });
		await emails.getByRole('link', { name: new RegExp(checked) }).click();
		await expect(visitor).toHaveURL(new RegExp(`${brandPath}/[^/]+$`));
		const link = new URL(visitor.url()).pathname;
		const frame = shown(visitor.locator(`iframe[title="Email from ${shop.name}: ${checked}"]`));
		await expect(frame).toBeVisible();

		// The frame is the reader's: sandboxed, and the page is out of its reach (ADR-002).
		await expect(frame).toHaveAttribute('sandbox', 'allow-popups allow-popups-to-escape-sandbox');
		expect(
			await frame.evaluate((element: HTMLIFrameElement) => element.contentDocument)
		).toBeNull();

		// Signed in, nothing of the session reaches the frame's document.
		await designer.goto(link);
		const signedInFrame = shown(designer.locator('iframe'));
		await expect(signedInFrame).toBeVisible();
		// From the content origin (issue 61) the frame is on another site, which none of the
		// session's cookies are sent to. Rendered in place, its document carries none of them.
		await frameSource(signedInFrame);
		const src = await signedInFrame.getAttribute('src');
		const loaded = src ?? (await signedInFrame.getAttribute('srcdoc')) ?? '';
		const cookies = await designer.context().cookies();
		if (src) {
			const host = new URL(src).hostname;
			for (const { domain } of cookies) {
				const site = domain.replace(/^\./, '');
				expect(host === site || host.endsWith(`.${site}`)).toBe(false);
			}
		} else {
			expect(loaded).toContain('<');
		}
		for (const cookie of cookies) {
			if (cookie.value.length >= 8) expect(loaded).not.toContain(cookie.value);
		}
		expect(loaded).not.toMatch(/eyJ[\w-]+\.[\w-]+/);

		// The pages' HTML carries no subscriber data, follower counts or subscribers-only titles.
		for (const path of ['/brands', brandPath, link]) {
			const html = await (await visitor.request.get(path)).text();
			expect(html).toContain(shop.name);
			expect(html).not.toContain(neverPublic);
			expect(html).not.toMatch(/\d[\d,]*\s+followers?\b/i);
			for (const person of Object.values(seedPeople)) expect(html).not.toContain(person.email);
		}

		// Subscribers only again: gone from the brand page and its link.
		await setVisibility(designer, 'Subscribers only');
		await visitor.goto(link);
		await notFound(visitor);
		await visitor.goto(brandPath);
		await expect(visitor.getByText('No public emails yet')).toBeVisible();

		// Public, but its publisher suspended: the brand and the email are both gone.
		await setVisibility(designer, 'Public');
		await suspend(admin);
		await visitor.goto(link);
		await notFound(visitor);
		await visitor.goto(brandPath);
		await notFound(visitor);
		await visitor.goto('/brands');
		await expect(visitor.getByRole('searchbox', { name: 'Search brands' })).toBeVisible();
		await expect(visitor.getByText(shop.name)).toHaveCount(0);
	} finally {
		await reinstate(admin);
		await setVisibility(designer, 'Subscribers only');
		for (const page of [designer, admin, visitor]) await page.context().close();
	}
});

test('a taken-down public email leaves the public pages, and restoring brings it back', async ({
	browser
}) => {
	test.setTimeout(180_000);
	const designer = await signedIn(browser, 'publicPagesDesigner');
	const admin = await signedIn(browser, 'admin');
	const visitor = await signedOut(browser);
	const emails = visitor.getByRole('list', { name: `Public emails from ${shop.name}` });
	const email = emails.getByRole('link', { name: new RegExp(checked) });

	try {
		await reinstate(admin);
		await restoreCheck(admin);
		await setVisibility(designer, 'Public');
		await visitor.goto(brandPath);
		await email.click();
		await expect(visitor).toHaveURL(new RegExp(`${brandPath}/[^/]+$`));
		const link = new URL(visitor.url()).pathname;

		// The admin decides on the real thing, in the sheet, and the action is logged.
		await openShop(admin);
		await checkRow(admin)
			.getByRole('button', { name: new RegExp(`^${checked}`) })
			.click();
		const sheet = admin.getByRole('dialog', { name: checked });
		await expect(
			sheet.locator(`iframe[title="Promotion from ${shop.name}: ${checked}"]`)
		).toBeVisible();
		await admin.keyboard.press('Escape');
		await expect(sheet).toBeHidden();

		await takeDown(admin);
		const history = admin.getByRole('region', { name: 'History' }).getByRole('listitem').first();
		await expect(history).toContainText(`Morgan Reyes took down ${checked}`);
		await expect(history).toContainText('Spam or misleading');

		await visitor.goto(link);
		await notFound(visitor);
		await visitor.goto(brandPath);
		await expect(visitor.getByText('No public emails yet')).toBeVisible();
		expect(await (await visitor.request.get(brandPath)).text()).not.toContain(checked);

		// The publisher sees it taken down, with the reason, and can only preview it.
		await designer.goto('/studio/promotions');
		const studioRow = designer.getByRole('row').filter({ hasText: checked });
		await expect(studioRow).toContainText('Taken down');
		await expect(studioRow).toContainText('Spam or misleading');
		await studioRow.getByRole('button', { name: `Actions for ${checked}` }).click();
		await expect(designer.getByRole('menuitem', { name: 'Preview' })).toBeVisible();
		await expect(designer.getByRole('menuitem', { name: /subscribers only|public/i })).toHaveCount(
			0
		);
		await designer.keyboard.press('Escape');

		// Restored, it is back at the same address.
		await checkRow(admin)
			.getByRole('button', { name: `Restore ${checked}` })
			.click();
		await expect(
			checkRow(admin).getByRole('button', { name: `Take down ${checked}` })
		).toBeFocused();
		await expect(history).toContainText(`Morgan Reyes restored ${checked}`);
		await visitor.goto(link);
		await expect(shown(visitor.locator('iframe'))).toBeVisible();
	} finally {
		await restoreCheck(admin);
		await setVisibility(designer, 'Subscribers only');
		for (const page of [designer, admin, visitor]) await page.context().close();
	}
});

/** WCAG 2.2 AA rules axe can check. The promotion inside the frame is the publisher's own. */
const axe = (page: Page) =>
	new AxeBuilder({ page })
		.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
		.exclude('iframe')
		.analyze();

for (const viewport of [
	{ name: 'desktop', width: 1280, height: 800 },
	{ name: 'phone', width: 375, height: 812 }
]) {
	test(`the public pages pass axe's WCAG 2.2 AA checks, ${viewport.name}`, async ({ page }) => {
		await page.setViewportSize(viewport);
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto('/brands');
		expect((await axe(page)).violations).toEqual([]);
		await page.goto('/brands/northwind-coffee');
		expect((await axe(page)).violations).toEqual([]);
		await page
			.getByRole('list', { name: 'Public emails from Northwind Coffee' })
			.getByRole('link')
			.first()
			.click();
		await expect(shown(page.locator('iframe'))).toBeVisible();
		// The email's title arrives with its metadata, just after the page.
		await expect(page).toHaveTitle(/· Northwind Coffee · Unicorn Email$/);
		expect((await axe(page)).violations).toEqual([]);
	});
}

test('the brand pages work from the keyboard alone', async ({ page }) => {
	await page.goto('/brands');
	const search = page.getByRole('searchbox', { name: 'Search brands' });
	await search.focus();
	await page.keyboard.type('northwind');
	const brand = page.getByRole('link', { name: /Northwind Coffee/ });
	// Tab from the search past the category chips to the first row.
	for (let i = 0; i < 20 && !(await brand.evaluate((el) => el === document.activeElement)); i++) {
		await page.keyboard.press('Tab');
	}
	await expect(brand).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL('/brands/northwind-coffee');
	const email = page
		.getByRole('list', { name: 'Public emails from Northwind Coffee' })
		.getByRole('link')
		.first();
	await email.focus();
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/brands\/northwind-coffee\/[^/]+$/);
	await expect(page.getByRole('button', { name: 'Copy link' })).toBeVisible();
});
