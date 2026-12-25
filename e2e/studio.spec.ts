import { clerk } from '@clerk/testing/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { seedPeople, type SeedPerson } from '../convex/lib/seedData';
import { paneFrameWidth } from '../lib/preview-width';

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

/**
 * Puts the cursor at the very start of an editor's file, and checks it got there: in CI a
 * Ctrl+Home pressed as the editor takes focus has been lost, and the text typed after it went
 * wherever the click left the cursor. Focus is taken again on each try because a popover or
 * menu closed just before hands focus back to its trigger only once its exit animation ends,
 * which can be after the editor took it.
 */
async function toStart(page: Page, editor: Locator) {
	await expect(async () => {
		await editor.focus();
		await expect(editor).toBeFocused({ timeout: 500 });
		await page.keyboard.press('ControlOrMeta+Home');
		const atStart = await editor.evaluate((content) => {
			const selection = getSelection();
			if (!selection?.isCollapsed || !selection.anchorNode) return false;
			const before = document.createRange();
			before.setStart(content, 0);
			before.setEnd(selection.anchorNode, selection.anchorOffset);
			return before.toString() === '';
		});
		expect(atStart).toBe(true);
	}).toPass({ timeout: 5_000 });
}

/** The first line of the seeded walnut draft's HTML, to see the restored copy arrive. */
const seededFirstLine = '<main class="bg-[#f6efe6] font-sans text-stone-900">';

/**
 * With the history open, restores the walnut draft's seeded first revision, showing older
 * revisions until it appears. Restoring what is already there adds no revision.
 */
async function restoreSeeded(page: Page) {
	const restore = page.getByRole('button', { name: 'Restore revision 1', exact: true });
	const older = page.getByRole('button', { name: 'Show older revisions', disabled: false });
	const revisions = page
		.getByRole('list', { name: 'Revisions, newest first' })
		.getByRole('listitem');
	await expect(revisions.first()).toBeVisible();
	// A draft just started has only its first revision, with nothing to restore.
	if ((await revisions.count()) === 1 && !(await older.isVisible())) return;
	while (!(await restore.isVisible()) && (await older.isVisible())) {
		await older.click();
		await expect(restore.or(older)).toBeVisible();
	}
	await restore.click();
	await expect(page.getByText('Restored revision 1.')).toBeVisible();
}

/**
 * Shows the dashboard with the walnut draft on it. Someone testing by hand on the shared
 * deployment can have published the draft: then start it again from its template, as the seed did.
 */
async function withWalnutDraft(page: Page) {
	await page.goto('/studio');
	const edit = page.getByRole('link', { name: `Edit ${walnut}` }).first();
	// One or the other shows once the drafts have loaded.
	await expect(
		page.getByText('Pick up where you left off').or(page.getByText('No drafts in progress'))
	).toBeVisible();
	if (await edit.isVisible()) return edit;
	await page.getByRole('button', { name: 'New promotion' }).click();
	await expect(page).toHaveURL('/studio/new');
	await page.getByRole('tab', { name: /Your templates/ }).click();
	await page.getByRole('button', { name: /Seasonal collection/ }).click();
	await page.getByLabel('Promotion name').fill(walnut);
	await page.getByRole('button', { name: 'Start promotion' }).click();
	await expect(page).toHaveURL(/\/studio\/templates\/[^/]+$/);
	await expect(saveStatus(page)).toHaveText('Saved');
	await page.goto('/studio');
	await expect(edit).toBeVisible();
	return edit;
}

/**
 * Opens the seeded walnut draft from the dashboard, put back to its seeded revision first. The
 * draft is shared, and a run that stopped partway (CI cancels a run when a newer commit arrives)
 * can leave its edit anywhere in it, not only where tests type, so it is always restored rather
 * than checked.
 */
async function openWalnut(page: Page) {
	await (await withWalnutDraft(page)).click();
	await expect(page).toHaveURL(/\/studio\/templates\/[^/]+$/);
	await expect(page.getByRole('heading', { name: walnut })).toBeAttached();
	await expect(saveStatus(page)).toHaveText('Saved');
	await page.getByRole('button', { name: 'Revision history' }).click();
	await restoreSeeded(page);
	await page.keyboard.press('Escape');
	await expect(html(page).locator('.cm-line').first()).toHaveText(seededFirstLine);
	await expect(saveStatus(page)).toHaveText('Saved');
}

test('the studio lists show only this publisher, and Edit opens the draft', async ({ page }) => {
	await signIn(page, 'alderOakDesigner');
	await expect(await withWalnutDraft(page)).toBeVisible();
	await expect(page.getByText('Pick up where you left off')).toBeVisible();

	const nav = page.getByRole('navigation', { name: 'Studio' });
	await nav.getByRole('link', { name: 'Promotions' }).click();
	await expect(page.getByRole('row').filter({ hasText: autumn })).toContainText('Published');
	// A copy published by hand can be listed beside the draft.
	await expect(
		page.getByRole('row').filter({ hasText: walnut }).filter({ hasText: 'Draft' }).first()
	).toBeVisible();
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

	await toStart(page, html(page));
	await page.keyboard.insertText('<!-- e2e -->');
	await expect(saveStatus(page)).toHaveText('Saved', { timeout: 10_000 });
	await page.reload();
	await expect(html(page)).toContainText('<!-- e2e -->');

	// Undo it, and leave straight away: Back saves before it goes.
	await toStart(page, html(page));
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

	// An unclosed CSS block isn't saved, and says why. Typed at the very start: a typed newline
	// at the end of the CSS took the draft's final newline with it when undone.
	await toStart(page, css(page));
	await page.keyboard.insertText('.e2e {');
	await expect(page.getByText('Not saved: the CSS has an error')).toBeVisible();
	await toStart(page, css(page));
	for (let i = 0; i < '.e2e {'.length; i++) await page.keyboard.press('Delete');
	await expect(saveStatus(page)).toHaveText('Saved', { timeout: 10_000 });
});

test('the live preview follows edits once typing pauses, at the chosen width', async ({ page }) => {
	await signIn(page, 'alderOakDesigner');
	await openWalnut(page);

	const frame = page.locator(`iframe[title="Live preview of ${walnut}"]`);
	const canvas = page.locator('[data-slot="preview-canvas"]');
	const canvasWidth = () => canvas.evaluate((element) => element.getBoundingClientRect().width);

	// The reader's own frame and sandbox, and the app's origin is out of its reach.
	await expect(frame).toHaveAttribute('sandbox', 'allow-popups allow-popups-to-escape-sandbox');
	expect(await frame.evaluate((element: HTMLIFrameElement) => element.contentDocument)).toBeNull();

	// Pane is the default: the inbox reading pane's width, plus the canvas border.
	const width = page.getByRole('button', { name: /^Preview width/ });
	await expect(width).toHaveAccessibleName(/^Preview width: Pane \d+ px$/);
	expect(await canvasWidth()).toBe(paneFrameWidth + 2);

	await width.click();
	await page.getByRole('menuitemradio', { name: /Mobile/ }).click();
	await expect(width).toHaveAccessibleName(/^Preview width: Mobile \d+ px$/);
	await expect.poll(canvasWidth).toBe(375 + 2);
	await expect(page.getByRole('menu')).toBeHidden();

	await width.click();
	await page.getByRole('menuitemradio', { name: /Custom/ }).click();
	const custom = page.getByLabel('Width', { exact: true });
	await custom.fill('300');
	await expect.poll(canvasWidth).toBe(300 + 2);
	await page.keyboard.press('Escape');
	// The menu has closed once focus is back on its trigger.
	await expect(width).toBeFocused();

	// An edit reaches the preview after a pause, and is taken out again.
	await toStart(page, html(page));
	await page.keyboard.insertText('<p>e2e preview</p>');
	await expect(frame).toHaveAttribute('srcdoc', /e2e preview/);
	await toStart(page, html(page));
	for (let i = 0; i < '<p>e2e preview</p>'.length; i++) await page.keyboard.press('Delete');
	await expect(frame).not.toHaveAttribute('srcdoc', /e2e preview/);
	await expect(saveStatus(page)).toHaveText('Saved', { timeout: 10_000 });
});

test('the preview shows the draft sanitized, as readers would get it', async ({ page }) => {
	await signIn(page, 'alderOakDesigner');
	await openWalnut(page);
	const frame = page.locator(`iframe[title="Live preview of ${walnut}"]`);

	const hostile = '<p onclick="alert(1)">e2e sanitized</p><script>alert(1)</script>';
	await toStart(page, html(page));
	await page.keyboard.insertText(hostile);
	await expect(frame).toHaveAttribute('srcdoc', /<p>e2e sanitized<\/p>/);
	expect(await frame.getAttribute('srcdoc')).not.toMatch(/onclick|<script/);

	await toStart(page, html(page));
	for (let i = 0; i < hostile.length; i++) await page.keyboard.press('Delete');
	await expect(frame).not.toHaveAttribute('srcdoc', /e2e sanitized/);
	await expect(saveStatus(page)).toHaveText('Saved', { timeout: 10_000 });
});

test('Use Tailwind CSS compiles utilities the app never ships, and flags @plugin', async ({
	page
}) => {
	// Undoing every edit key by key takes a while.
	test.setTimeout(90_000);
	await signIn(page, 'alderOakDesigner');
	await openWalnut(page);
	const frame = page.locator(`iframe[title="Live preview of ${walnut}"]`);
	const nameMenu = page.getByRole('button', { name: walnut });
	const useTailwind = page.getByRole('menuitemcheckbox', { name: 'Use Tailwind CSS' });
	const cssEditor = page.locator('.cm-editor').filter({ has: css(page) });
	const added = '<p class="text-fuchsia-700 tracking-[0.42em]">e2e tailwind</p>';
	// Typed at the very start of the CSS, so undoing it never depends on how the editor treats
	// a typed newline.
	const plugin = '@plugin "e2e";';

	try {
		await nameMenu.click();
		await expect(useTailwind).not.toBeChecked();
		await useTailwind.click();
		await page.keyboard.press('Escape');
		await page.getByRole('tab', { name: 'CSS' }).click();
		await expect(css(page)).toContainText('@import "tailwindcss";');

		// A utility nowhere in the app's own build, compiled in the browser for the preview.
		await page.getByRole('tab', { name: 'HTML' }).click();
		await toStart(page, html(page));
		await page.keyboard.insertText(added);
		await expect(frame).toHaveAttribute('srcdoc', /\.text-fuchsia-700\{/);
		await expect(frame).toHaveAttribute('srcdoc', /letter-spacing:0?\.42em/);

		// @plugin is refused, underlined where it is written, with the reason.
		await page.getByRole('tab', { name: 'CSS' }).click();
		await toStart(page, css(page));
		await page.keyboard.insertText(plugin);
		// The mark may be split where it overlaps the CSS parser's warning on "e2e".
		const underline = cssEditor.locator('.cm-lintRange-error').first();
		await expect(underline).toContainText('@plugin');
		await underline.hover();
		await expect(page.getByText('Tailwind plugins aren’t available here')).toBeVisible();
	} finally {
		// Put the seeded draft back however far the test got. Moving the mouse away first closes
		// the problem's tooltip, which would otherwise cover the code.
		await page.mouse.move(0, 0);
		await page.keyboard.press('Escape');
		await page.getByRole('tab', { name: 'CSS' }).click();
		await toStart(page, css(page));
		if ((await css(page).textContent())?.startsWith(plugin)) {
			for (let i = 0; i < plugin.length; i++) await page.keyboard.press('Delete');
		}
		await nameMenu.click();
		if ((await useTailwind.getAttribute('aria-checked')) === 'true') await useTailwind.click();
		await page.keyboard.press('Escape');
		await expect(nameMenu).toBeFocused();
		await page.getByRole('tab', { name: 'HTML' }).click();
		await toStart(page, html(page));
		if ((await html(page).textContent())?.startsWith(added)) {
			for (let i = 0; i < added.length; i++) await page.keyboard.press('Delete');
		}
		await expect(saveStatus(page)).toHaveText('Saved', { timeout: 10_000 });
	}
	await expect(frame).not.toHaveAttribute('srcdoc', /e2e tailwind/);
	await page.getByRole('tab', { name: 'CSS' }).click();
	await expect(css(page)).not.toContainText('@import "tailwindcss"');
});

test('Publish shows the prepublish checks; a script must be fixed, and Go to finds it', async ({
	page
}) => {
	test.setTimeout(90_000);
	await signIn(page, 'alderOakDesigner');
	await openWalnut(page);
	const publish = page.getByRole('button', { name: 'Publish', exact: true });
	const checksRow = page.getByRole('button', { name: /^Checks/ });
	const script = '<script>alert(1)</script>';
	let draftChanged = false;

	try {
		await publish.click();
		await expect(checksRow).toContainText('All passed');
		await expect(page.getByRole('button', { name: 'Continue' })).toBeEnabled();
		await page.keyboard.press('Escape');
		// The panel has closed once focus is back on Publish.
		await expect(publish).toBeFocused();

		// A script must be fixed.
		draftChanged = true;
		await toStart(page, html(page));
		await page.keyboard.insertText(script);
		await expect(saveStatus(page)).toHaveText('Saved', { timeout: 10_000 });
		await publish.click();
		await expect(checksRow).toContainText('1 to fix');
		await page.getByRole('button', { name: 'Review checks' }).click();
		const mustFix = page.getByRole('region', { name: 'Must fix' });
		await expect(mustFix).toContainText('1 thing isn’t allowed in the HTML');
		await expect(page.getByText('Fix what’s marked Must fix to continue.')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();

		// Go to selects it in the HTML.
		await mustFix.getByRole('button', { name: 'Go to HTML line 1: <script>' }).click();
		await expect(html(page)).toBeFocused();
		expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(script);

		// Typing replaces the selection, so the script is gone and the checks pass again.
		await page.keyboard.press('Delete');
		await expect(html(page)).not.toContainText('<script>');
		await expect(saveStatus(page)).toHaveText('Saved', { timeout: 10_000 });
		draftChanged = false;
		await publish.click();
		await expect(checksRow).toContainText('All passed');
	} finally {
		// A failure partway leaves the script in the seeded draft: restore its first revision.
		if (draftChanged) {
			await page.keyboard.press('Escape');
			await page.getByRole('button', { name: 'Revision history' }).click();
			await restoreSeeded(page);
			await page.keyboard.press('Escape');
		}
	}
});

test('an image on another site must be fixed, and the frame never loads it', async ({ page }) => {
	test.setTimeout(90_000);
	await signIn(page, 'alderOakDesigner');
	await openWalnut(page);
	// Chromium reports a request the frame's policy blocks, so what matters is why it failed.
	const failures: (string | undefined)[] = [];
	page.on('requestfailed', (request) => {
		if (request.url().includes('cdn.example')) failures.push(request.failure()?.errorText);
	});
	const image = '<img src="https://cdn.example/a.png" alt="A">';
	let draftChanged = false;

	try {
		draftChanged = true;
		await toStart(page, html(page));
		await page.keyboard.insertText(image);
		await expect(saveStatus(page)).toHaveText('Saved', { timeout: 10_000 });
		await page.getByRole('button', { name: 'Publish', exact: true }).click();
		await expect(page.getByRole('button', { name: /^Checks/ })).toContainText('1 to fix');
		await page.getByRole('button', { name: 'Review checks' }).click();
		const mustFix = page.getByRole('region', { name: 'Must fix' });
		await expect(mustFix).toContainText('1 image doesn’t load safely');
		await expect.poll(() => failures).toContain('csp');
		expect(failures.filter((failure) => failure !== 'csp')).toEqual([]);

		await mustFix.getByRole('button', { name: /an image on another site/ }).click();
		await expect(html(page)).toBeFocused();
		await page.keyboard.press('Delete');
		await expect(html(page)).not.toContainText('cdn.example');
		await expect(saveStatus(page)).toHaveText('Saved', { timeout: 10_000 });
		draftChanged = false;
	} finally {
		// A failure partway leaves the image in the seeded draft: restore its first revision.
		if (draftChanged) {
			await page.keyboard.press('Escape');
			await page.getByRole('button', { name: 'Revision history' }).click();
			await restoreSeeded(page);
			await page.keyboard.press('Escape');
		}
	}
});

/** Continue from the Publish panel's start to when it goes out. */
async function continueToWhen(page: Page) {
	const when = page.getByRole('heading', { name: 'When should it go out?' });
	const who = page.getByRole('heading', { name: 'Who is it for?' });
	const next = page.getByRole('button', { name: 'Continue' });
	await next.click();
	// A publisher with topics is asked who it's for first. The seed gives it none, but someone
	// trying the app may have.
	await expect(when.or(who)).toBeVisible();
	if (await who.isVisible()) await next.click();
	await expect(when).toBeVisible();
}

test('Continue leads on to when and confirm; closing the panel goes back to the start', async ({
	page
}) => {
	// Stops before Publish now: the seeded draft is shared and stays unpublished.
	await signIn(page, 'alderOakDesigner');
	await openWalnut(page);
	const publish = page.getByRole('button', { name: 'Publish', exact: true });
	const subject = page.getByRole('textbox', { name: 'Subject' });
	const continueButton = page.getByRole('button', { name: 'Continue' });

	await publish.click();
	await expect(subject).toHaveValue(walnut);
	await expect(page.getByRole('button', { name: /^Checks/ })).toContainText('All passed');

	// The subject is required.
	await subject.fill('  ');
	await expect(continueButton).toBeDisabled();
	await expect(page.getByText('Add a subject to continue.')).toBeVisible();
	await subject.fill('The walnut side table');
	await page.getByRole('textbox', { name: 'Preheader' }).fill('Made to order in six weeks');

	await continueToWhen(page);
	await expect(page.getByRole('radio', { name: /^Now/ })).toBeChecked();
	await expect(page.getByText(/followers? of Alder & Oak will receive it\./)).toBeVisible();

	await continueButton.click();
	await expect(page.getByRole('heading', { name: 'Publish now?' })).toBeVisible();
	await expect(page.getByText('This starts delivering straight away to')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Publish now' })).toBeEnabled();
	await page.getByRole('button', { name: 'Back' }).click();
	await expect(page.getByRole('heading', { name: 'When should it go out?' })).toBeVisible();

	// Later asks for a date and time, and the confirmation names it. A time already past is
	// refused before confirming.
	await page.getByText('Pick a date and time').click();
	await expect(page.getByRole('radio', { name: /^Later/ })).toBeChecked();
	const date = page.getByLabel('Date', { exact: true });
	await expect(date).toBeVisible();
	await expect(page.getByText(/^Your time zone, /)).toBeVisible();
	await date.fill('2020-01-01');
	await continueButton.click();
	await expect(
		page.getByRole('alert').filter({ hasText: 'Choose a time at least a minute from now.' })
	).toBeVisible();
	const year = new Date().getFullYear() + 1;
	await date.fill(`${year}-06-15`);
	await page.getByLabel('Time', { exact: true }).fill('09:30');
	await continueButton.click();
	await expect(
		page.getByRole('heading', { name: 'Schedule for Jun 15 at 9:30 AM?' })
	).toBeVisible();
	await expect(
		page.getByText(/This goes out Jun 15 at 9:30 AM to everyone following then/)
	).toBeVisible();
	await expect(page.getByRole('button', { name: 'Schedule', exact: true })).toBeEnabled();
	await page.getByRole('button', { name: 'Back' }).click();

	// Closing goes back to the start, keeping what was typed.
	await page.keyboard.press('Escape');
	await publish.click();
	await expect(page.getByRole('heading', { name: 'Publish this promotion' })).toBeVisible();
	await expect(subject).toHaveValue('The walnut side table');
	await page.keyboard.press('Escape');
});

test('Send a test puts the draft in your own inbox, labelled Test', async ({ page }) => {
	test.setTimeout(90_000);
	await signIn(page, 'alderOakDesigner');
	await openWalnut(page);
	const tests = page.getByRole('checkbox', { name: `Select ${walnut}` });
	let sent = false;

	try {
		await page.getByRole('button', { name: 'Publish', exact: true }).click();
		await expect(page.getByRole('button', { name: /^Checks/ })).toContainText('All passed');
		await continueToWhen(page);
		await page.getByRole('button', { name: 'Send a test to my inbox first' }).click();
		await expect(page.getByText('Test sent to your own inbox.')).toBeVisible({ timeout: 20_000 });
		sent = true;
		await page.keyboard.press('Escape');

		// Sam follows nobody, so the only walnut promotion in Sam's inbox is the test.
		await page.goto('/inbox');
		const row = page.getByRole('row').filter({ hasText: walnut }).first();
		await expect(row).toContainText('Test');
		await row.locator('[data-row-open]').click();
		await expect(page.getByRole('heading', { name: `Test ${walnut}` })).toBeVisible();
		await page.keyboard.press('Escape');
	} finally {
		// Delete every test of the walnut draft, this run's and any a stopped run left.
		await page.goto('/inbox');
		await expect(page.getByRole('heading', { name: 'Inbox' })).toBeVisible();
		// Wait for the list: before it loads there is nothing to find.
		if (sent) await expect(tests.first()).toBeVisible();
		for (const box of await tests.all()) await box.check();
		if (await tests.count()) {
			await page.getByRole('button', { name: 'Delete', exact: true }).click();
			await expect(tests).toHaveCount(0);
		}
	}
});

// A 1×1 PNG.
const tinyPng = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
	'base64'
);

test('Assets: upload an image, refuse an SVG, insert it from the editor, then delete it', async ({
	page
}) => {
	test.setTimeout(90_000);
	await signIn(page, 'alderOakDesigner');
	const name = `e2e-${Date.now()}.png`;
	const picker = page.locator('input[type="file"]');
	// Whether the walnut draft may still hold the inserted tag.
	let draftChanged = false;

	await page.goto('/studio/assets');
	await page
		.getByRole('navigation', { name: 'Studio' })
		.getByRole('link', { name: 'Assets' })
		.waitFor();
	try {
		await picker.setInputFiles([
			{ name, mimeType: 'image/png', buffer: tinyPng },
			{
				name: 'menu.svg',
				mimeType: 'image/svg+xml',
				buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')
			}
		]);
		const refusal = page.getByRole('alert').filter({ hasText: 'wasn’t uploaded' });
		await expect(refusal).toContainText('menu.svg wasn’t uploaded');
		await expect(refusal).toContainText('SVG isn’t supported');
		await expect(page.getByText(name)).toBeVisible({ timeout: 15_000 });
		await expect(page.getByText(/PNG · 1 KB · Not used yet/)).toBeVisible();

		// The table shows the same image.
		await page
			.getByRole('radio', { name: 'Table' })
			.or(page.getByRole('button', { name: 'Table' }))
			.click();
		await expect(page.getByRole('row').filter({ hasText: name })).toContainText('Not used yet');

		// Its URL serves the image.
		const image = page.getByRole('row').filter({ hasText: name }).locator('img');
		const src = await image.getAttribute('src');
		expect(src).toMatch(/\/assets\/[a-z0-9]+$/);
		const served = await page.request.get(src!);
		expect(served.headers()['content-type']).toBe('image/png');

		// Insert from the editor's Images panel puts an <img> at the cursor, then undo.
		await openWalnut(page);
		await toStart(page, html(page));
		await page.getByRole('button', { name: 'Images' }).click();
		draftChanged = true;
		// The preview loads it: the frame allows images from Unicorn Email.
		const previewed = page.waitForResponse((response) => response.url() === src && response.ok());
		await page.getByRole('button', { name: `Insert ${name}` }).click();
		await expect(html(page)).toContainText(`<img src="${src}" alt="">`);
		await previewed;
		// The cursor is in the alt text, so typing describes the image.
		await page.keyboard.insertText('e2e');
		await expect(html(page)).toContainText(`<img src="${src}" alt="e2e">`);
		await page.keyboard.press('ControlOrMeta+z');
		await page.keyboard.press('ControlOrMeta+z');
		await expect(html(page)).not.toContainText(src!);
		await expect(saveStatus(page)).toHaveText('Saved', { timeout: 10_000 });
		draftChanged = false;
	} finally {
		// A failure after Insert leaves the tag in the seeded draft: restore its first revision.
		if (draftChanged) {
			await openWalnut(page).catch(() => {});
			await page.getByRole('button', { name: 'Revision history' }).click();
			await restoreSeeded(page);
			await page.keyboard.press('Escape');
		}
		// Delete every image a run of this test uploaded, however far it got.
		await page.goto('/studio/assets');
		await page.getByRole('searchbox').or(page.getByLabel('Search images')).waitFor();
		const leftover = page.getByRole('button', { name: /^Actions for e2e-\d+\.png$/ });
		while ((await leftover.count()) > 0) {
			const before = await leftover.count();
			await leftover.first().click();
			await page.getByRole('menuitem', { name: 'Delete' }).click();
			await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
			// The dialog closes once the delete is done; while it's open the page is hidden from
			// role queries, so count only after.
			await expect(page.getByRole('dialog')).toHaveCount(0);
			await expect(leftover).toHaveCount(before - 1);
		}
	}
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
