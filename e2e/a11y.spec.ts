import AxeBuilder from '@axe-core/playwright';
import { clerk } from '@clerk/testing/playwright';
import { expect, test, type Page } from '@playwright/test';
import { seedPeople, type SeedPerson } from '../convex/lib/seedData';

// The accessibility pass (issue 58): WCAG 2.2 AA rules on every screen, in light and dark. It only
// reads and opens dialogs; nothing is changed. Promotions are the publisher's content and sit in
// their sandboxed frame, so they aren't scanned here.

/** The orange "Development mode" badge on Clerk's card, which production doesn't have. */
const clerkDevelopmentBadge = 'background color: #f36b16';
/** Base UI's own hidden focus guards in dialogs, which WebKit's accessibility tree reports. */
const baseUiFocusGuard = 'data-base-ui-focus-guard';
const notOurs = [clerkDevelopmentBadge, baseUiFocusGuard];

const violations = async (page: Page) => {
	const { violations } = await new AxeBuilder({ page })
		.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
		.exclude('iframe')
		.analyze();
	return violations
		.map((v) => ({
			rule: v.id,
			help: v.help,
			nodes: v.nodes
				.map((n) => `${n.html.slice(0, 160)} :: ${n.failureSummary?.split('\n')[1]?.trim()}`)
				.filter((node) => !notOurs.some((part) => node.includes(part)))
		}))
		.filter((v) => v.nodes.length > 0);
};

async function signIn(page: Page, person: SeedPerson) {
	// Clerk has to load on a public page before it can sign in.
	await page.goto('/brands');
	await clerk.signIn({ page, emailAddress: seedPeople[person].email });
	// Some browsers reload the page as the session starts.
	await page.waitForLoadState('networkidle');
}

/** Scans what is on screen once it has settled, in both themes. */
async function scan(page: Page, name: string) {
	// Dialogs and sheets animate in, and contrast is measured on what is painted.
	await page.waitForTimeout(500);
	for (const colorScheme of ['light', 'dark'] as const) {
		await page.emulateMedia({ colorScheme });
		await page.waitForTimeout(250);
		expect.soft(await violations(page), `${name} (${colorScheme})`).toEqual([]);
	}
}

/** Next keeps a page you left mounted but hidden, so match only what is on screen. */
const shown = (page: Page, role: Parameters<Page['getByRole']>[0], name: string | RegExp) =>
	page.getByRole(role, { name }).filter({ visible: true }).first();

test.describe.configure({ mode: 'parallel', timeout: 180_000 });

test('signed-out screens', async ({ page }) => {
	for (const path of [
		'/',
		'/brands',
		'/brands/alder-oak',
		'/sign-in',
		'/sign-up',
		'/account-deleted',
		'/privacy'
	]) {
		await page.goto(path);
		await page.waitForLoadState('networkidle');
		await scan(page, path);
	}
});

test('subscriber screens', async ({ page }) => {
	await signIn(page, 'subscriberOne');
	await page.goto('/inbox');
	await expect(page.locator('[data-row-open]').filter({ visible: true }).first()).toBeVisible();
	await page.waitForLoadState('networkidle');
	await scan(page, '/inbox');

	// The first promotion in the list, in the reading pane.
	await page.locator('[data-row-open]').filter({ visible: true }).first().click();
	// Phones open the immersive reader straight away.
	await expect(page).toHaveURL(/\/inbox\/[^/?]+/);
	await page.waitForLoadState('networkidle');
	await scan(page, 'reader');
	await shown(page, 'button', /^Report/).click();
	await expect(page.getByRole('dialog')).toBeVisible();
	await scan(page, 'report dialog');
	await page.keyboard.press('Escape');

	await page.goto(`${page.url().replace(/\/expand$/, '')}/expand`);
	await page.waitForLoadState('networkidle');
	await scan(page, 'immersive reader');

	await page.goto('/subscriptions');
	await page.waitForLoadState('networkidle');
	await scan(page, '/subscriptions');
	await page.getByRole('switch').filter({ visible: true }).first().click();
	await expect(page.getByRole('dialog')).toBeVisible();
	await scan(page, 'follow dialog');
	await page.keyboard.press('Escape');

	await page.goto('/guides');
	await page.waitForLoadState('networkidle');
	await scan(page, '/guides');

	await page.goto('/account');
	await page.waitForLoadState('networkidle');
	await scan(page, '/account');
	await page.getByRole('button', { name: 'Delete account' }).click();
	await expect(page.getByRole('dialog')).toBeVisible();
	await scan(page, 'delete dialog');
	await page.keyboard.press('Escape');

	await page.goto('/welcome');
	await page.waitForLoadState('networkidle');
	await scan(page, '/welcome');
	await page.getByRole('button', { name: /Publish promotions/ }).click();
	await page.getByRole('button', { name: 'Continue' }).click();
	await scan(page, 'application');
});

test('studio screens', async ({ page }) => {
	await signIn(page, 'alderOakDesigner');
	for (const path of [
		'/studio',
		'/studio/promotions',
		'/studio/templates',
		'/studio/assets',
		'/activity',
		// The designer is their brand's owner, so they answer its reports.
		'/moderation'
	]) {
		await page.goto(path);
		await page.waitForLoadState('networkidle');
		await scan(page, path);
	}
	await page.goto('/studio');
	await shown(page, 'link', /^Edit /).click();
	await expect(page).toHaveURL(/\/studio\/templates\/[^/]+$/);
	await page.waitForLoadState('networkidle');
	await scan(page, 'editor');
	await page.getByRole('button', { name: 'Revision history' }).click();
	await scan(page, 'revision history');
	await page.keyboard.press('Escape');
	await page.getByRole('button', { name: 'Publish', exact: true }).click();
	await scan(page, 'publish panel');
});

test('admin screens', async ({ page }) => {
	await signIn(page, 'admin');
	await page.goto('/admin');
	await page.waitForLoadState('networkidle');
	await scan(page, '/admin');
	await page.getByRole('button', { name: /Copper Pot/ }).click();
	await page.getByRole('button', { name: 'Decline', exact: true }).click();
	await expect(page.getByRole('dialog')).toBeVisible();
	await scan(page, 'reason dialog');
	await page.keyboard.press('Escape');
	await page.getByRole('button', { name: 'Audit log' }).click();
	await scan(page, 'audit log');
	await page.keyboard.press('Escape');
	await page.goto('/moderation');
	await page.waitForLoadState('networkidle');
	await scan(page, '/moderation');
});

test('a dialog keeps keyboard focus, gives it back, and doesn’t slide with reduced motion', async ({
	page
}) => {
	await signIn(page, 'subscriberOne');
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/account');
	const open = page.getByRole('button', { name: 'Delete account' });
	await open.focus();
	// Held from before the dialog opens: once the page behind is hidden, the name matches the
	// dialog's own Delete account button instead.
	const opener = await open.elementHandle();
	await page.keyboard.press('Enter');
	const dialog = page.getByRole('dialog', { name: 'Delete your account?' });
	await expect(dialog.getByLabel('Type DELETE to confirm')).toBeFocused();
	await expect
		.poll(() =>
			dialog.evaluate((element) => getComputedStyle(element).getPropertyValue('--tw-enter-scale'))
		)
		.toBe('1');

	// Base UI's focus guards hand focus back a frame after Tab reaches them, so a held-down Tab
	// used to reach the page behind in between, or the page's body, with nothing visibly focused
	// (#188). The page is inert and Tab loops inside the dialog now, so record every element that
	// takes focus, however briefly, and focus dropping to the body, while Tab and Shift+Tab are
	// pressed as fast as they can be.
	await page.evaluate(() => {
		const reached: string[] = [];
		(window as unknown as { reachedBehind: string[] }).reachedBehind = reached;
		document.addEventListener('focusin', (event) => {
			const target = event.target as HTMLElement;
			if (!target.closest('[data-base-ui-portal]'))
				reached.push(`${target.tagName} ${target.textContent?.slice(0, 40)}`);
			else if (target.hasAttribute('data-base-ui-focus-guard')) reached.push('focus guard');
		});
		document.addEventListener('focusout', (event) => {
			if (event.relatedTarget === null) reached.push('the page body');
		});
	});
	for (let i = 0; i < 30; i++) await page.keyboard.press('Tab');
	for (let i = 0; i < 10; i++) await page.keyboard.press('Shift+Tab');
	await expect(dialog).toBeVisible();
	expect(
		await page.evaluate(() => (window as unknown as { reachedBehind: string[] }).reachedBehind)
	).toEqual([]);
	// The button that opened it sits on the inert page, and comes back once the dialog closes.
	expect(await opener?.evaluate((element) => element.closest('[inert]') !== null)).toBe(true);
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(open).toBeFocused();
	expect(await page.locator('[inert]').count()).toBe(0);
});
