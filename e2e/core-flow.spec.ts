import { clerk } from '@clerk/testing/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { seedPeople, seedPublishers, type SeedPerson } from '../convex/lib/seedData';
import { frameSource, frameText } from './promotion-frame';

// The core flow (issue 52): a designer creates a draft and previews it, a subscriber follows,
// the designer publishes, and the subscriber receives it, reads it in the pane and full screen,
// favorites it and archives it. An admin then takes it down and restores it (issue 54). It
// publishes the promotion as Public, then makes it subscribers
// only again from Promotions (issue 164). It runs on the core-flow test's own publisher and people from
// the seed, which nothing else reads, and names its promotion uniquely, so runs never meet. The
// subscriber follows before publishing, as only followers at that moment receive it. Cleanup
// unfollows and leaves the promotion subscribers only; each run's promotion and archived delivery
// stay, as its own record.

const shop = seedPublishers.find((p) => p.slug === 'core-flow-test-shop')!.name;

/** A browser of its own, signed in as `person`. */
async function signedIn(browser: Browser, person: SeedPerson): Promise<Page> {
	const page = await (await browser.newContext()).newPage();
	// Clerk has to load on a public page before it can sign in.
	await page.goto('/');
	await clerk.signIn({ page, emailAddress: seedPeople[person].email });
	return page;
}

/** Unfollows the shop in Subscriptions, waiting until it is saved. */
async function unfollow(subscriber: Page) {
	await subscriber.goto('/subscriptions');
	const followSwitch = subscriber.getByRole('switch', { name: `Follow ${shop}` });
	await expect(followSwitch).toBeChecked();
	await followSwitch.click();
	const dialog = subscriber.getByRole('dialog', { name: `Unfollow ${shop}?` });
	await dialog.getByRole('button', { name: 'Unfollow' }).click();
	await expect(dialog).toBeHidden();
	// The row stays, switched off, if anything was received; otherwise it leaves.
	await expect(
		subscriber.getByRole('switch', { name: `Follow ${shop}`, checked: true })
	).toHaveCount(0);
}

/** Makes the run's promotion subscribers only again from Promotions, checking it was public. */
async function makeSubscribersOnly(designer: Page, title: string) {
	await designer.goto('/studio/promotions');
	const row = designer.getByRole('row').filter({ hasText: title });
	await expect(row).toContainText('Public');
	await row.getByRole('button', { name: `Actions for ${title}` }).click();
	await designer.getByRole('menuitem', { name: 'Make subscribers only' }).click();
	await expect(row).toContainText('Subscribers only');
}

/** Restores the run's promotion on the admin page that took it down, waiting until it is saved. */
async function restore(admin: Page, title: string) {
	await admin.getByRole('button', { name: `Restore ${title}` }).click();
	await expect(admin.getByRole('button', { name: `Take down ${title}` })).toBeVisible();
}

/** Opens the run's reported promotion in the Moderator inbox, in the list for all brands. */
async function openReport(admin: Page, title: string) {
	await admin.goto('/moderation');
	await admin
		.getByRole('navigation', { name: 'Reports' })
		.getByRole('button')
		.filter({ hasText: title })
		.click();
	const review = admin.getByRole('region', { name: 'Report' });
	await expect(review.getByRole('heading', { level: 2 })).toHaveText(title);
	return review;
}

/** Keeps the run's promotion, so its report doesn't stay in the queue (issue 64). */
async function settleReport(admin: Page, title: string) {
	const review = await openReport(admin, title);
	await review.getByRole('button', { name: 'Keep it' }).click();
	await expect(admin.getByText(`Kept “${title}”.`)).toBeVisible();
}

/** Next keeps a page you left mounted but hidden, so match only what is on screen. */
const shown = <T extends ReturnType<Page['locator']>>(locator: T) =>
	locator.filter({ visible: true });

test('create, preview, publish, follow, receive, read, favorite and archive', async ({
	browser
}) => {
	test.setTimeout(180_000);
	const title = `Core flow ${new Date().toISOString().slice(0, 19)}`;
	const designer = await signedIn(browser, 'coreFlowDesigner');
	const subscriber = await signedIn(browser, 'coreFlowSubscriber');
	let following = false;
	let isPublic = false;
	let admin: Page | undefined;
	let takenDown = false;
	let reported = false;

	try {
		// The subscriber follows the shop from Brands, where it is alone in its category. A run
		// stopped before its cleanup leaves them following: unfollow first.
		const follow = subscriber.getByRole('button', { name: `Follow ${shop}` });
		const followSwitch = subscriber.getByRole('switch', { name: `Follow ${shop}` });
		const testing = async () => {
			await subscriber.goto('/brands');
			await subscriber.getByRole('button', { name: 'Testing', exact: true }).click();
		};
		await testing();
		const alreadyFollowing = subscriber.getByRole('button', { name: `Following ${shop}` });
		await expect(follow.or(alreadyFollowing)).toBeVisible();
		if (await alreadyFollowing.isVisible()) {
			await unfollow(subscriber);
			await testing();
		}
		await follow.click();
		const consent = subscriber.getByRole('dialog', { name: `Follow ${shop}?` });
		await consent.getByRole('button', { name: 'Follow' }).click();
		// The dialog closes once the follow is saved. While it is open the page behind it is out
		// of the accessibility tree, so the button reads as hidden before anything is saved.
		await expect(consent).toBeHidden();
		following = true;
		await expect(alreadyFollowing).toBeVisible();
		await subscriber.goto('/subscriptions');
		await expect(followSwitch).toBeChecked();

		// The designer creates a draft from the shop's template, and it shows in the preview.
		await designer.goto('/studio');
		await designer.getByRole('button', { name: 'New promotion' }).click();
		await expect(designer).toHaveURL('/studio/new');
		await designer.getByRole('tab', { name: /Your templates/ }).click();
		await designer.getByRole('button', { name: /Core flow template/ }).click();
		await designer.getByLabel('Promotion name').fill(title);
		await designer.getByRole('button', { name: 'Start promotion' }).click();
		await expect(designer).toHaveURL(/\/studio\/templates\/[^/]+$/);
		await expect(designer.locator('header output')).toHaveText('Saved');
		const preview = designer.locator(`iframe[title="Live preview of ${title}"]`);
		await expect(preview).toBeVisible();
		await expect.poll(() => preview.getAttribute('srcdoc')).toContain('The Autumn Table');

		// It publishes now, to the shop's followers, and as Public, on the shop's brand page too.
		await designer.getByRole('button', { name: 'Publish', exact: true }).click();
		await expect(designer.getByRole('textbox', { name: 'Subject' })).toHaveValue(title);
		await expect(designer.getByRole('button', { name: /^Checks/ })).toContainText('All passed');
		await designer.getByRole('button', { name: 'Continue' }).click();
		await expect(designer.getByRole('radio', { name: /^Subscribers only/ })).toBeChecked();
		// The radio itself is visually hidden; its card is what takes the click.
		await designer
			.getByText('Followers get it, and anyone can read it on your brand page.')
			.click();
		await expect(designer.getByRole('radio', { name: /^Public/ })).toBeChecked();
		await designer.getByRole('button', { name: 'Continue' }).click();
		await expect(designer.getByText(/also shows on your public brand page/)).toBeVisible();
		await designer.getByRole('button', { name: 'Publish now' }).click();
		isPublic = true;
		await expect(
			designer.getByRole('heading', { name: /^Published to \d+ followers?$/ })
		).toBeVisible({ timeout: 30_000 });
		await designer.keyboard.press('Escape');
		await expect(
			designer
				.locator('main')
				.locator('..')
				.getByText(/delivered$/)
		).toBeVisible();

		// From Promotions it becomes subscribers only again; making it public would ask first.
		await makeSubscribersOnly(designer, title);
		isPublic = false;
		const listed = designer.getByRole('row').filter({ hasText: title });
		await listed.getByRole('button', { name: `Actions for ${title}` }).click();
		await designer.getByRole('menuitem', { name: 'Make public…' }).click();
		const ask = designer.getByRole('dialog', { name: `Make “${title}” public?` });
		await ask.getByRole('button', { name: 'Cancel' }).click();
		await expect(ask).toBeHidden();
		await expect(listed).toContainText('Subscribers only');

		// The subscriber receives it, unread, in the inbox.
		await subscriber.goto('/inbox');
		const row = subscriber.locator('[data-row-open]').filter({ hasText: title, visible: true });
		await expect(row).toBeVisible({ timeout: 30_000 });
		await expect(row).toContainText(shop);

		// Opens it in the pane, then full screen: the same promotion in both.
		await row.click();
		const pane = subscriber.getByRole('dialog');
		const paneFrame = pane.locator('iframe');
		await expect(paneFrame).toBeVisible();
		const content = await frameSource(paneFrame);
		await expect.poll(() => frameText(paneFrame)).toContain('The Autumn Table');
		await pane.getByRole('button', { name: 'Expand' }).click();
		await expect(subscriber).toHaveURL(/\/inbox\/[^/?]+\/expand$/);
		const immersive = shown(subscriber.locator('iframe'));
		await expect(immersive).toBeVisible();
		expect(await frameSource(immersive)).toBe(content);

		// Favorites it, then archives it.
		await shown(subscriber.getByRole('button', { name: 'Favorite', exact: true })).click();
		await expect(shown(subscriber.getByRole('button', { name: 'Favorited' }))).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await shown(subscriber.getByRole('button', { name: 'Archive', exact: true })).click();
		await expect(shown(subscriber.getByRole('button', { name: 'Unarchive' }))).toBeVisible();

		// It has left the inbox for Archive, and is in Favorites.
		for (const folder of ['archive', 'favorites']) {
			await subscriber.goto(`/inbox?folder=${folder}`);
			await expect(row).toBeVisible();
		}
		await subscriber.goto('/inbox?folder=inbox');
		// Loaded once it shows a row or says it is empty.
		await expect(
			subscriber
				.locator('[data-row-open]')
				.filter({ visible: true })
				.first()
				.or(subscriber.getByText('Your inbox is empty'))
		).toBeVisible();
		await expect(row).toHaveCount(0);

		// The subscriber reports it, once: the button then says so, and stays that way.
		await subscriber.goto('/inbox?folder=favorites');
		await row.click();
		const readerFrame = subscriber.getByRole('dialog').locator('iframe');
		await expect(readerFrame).toBeVisible();
		await subscriber.getByRole('button', { name: 'Report', exact: true }).click();
		const report = subscriber.getByRole('dialog', { name: 'Report this promotion?' });
		await expect(report.getByRole('button', { name: 'Report', exact: true })).toBeDisabled();
		await report.getByRole('combobox', { name: 'Reason' }).click();
		await subscriber.getByRole('option', { name: 'Scam or misleading' }).click();
		await report.getByRole('textbox', { name: /Note/ }).fill('Checked by the core flow e2e test');
		await report.getByRole('button', { name: 'Report', exact: true }).click();
		await expect(report).toBeHidden();
		reported = true;
		await expect(subscriber.getByRole('button', { name: 'Reported' })).toHaveAttribute(
			'aria-disabled',
			'true'
		);

		// An admin takes it down: an open reader says it was removed, and it leaves every folder.
		admin = await signedIn(browser, 'admin');
		// It is in the moderation queue (issue 64).
		const review = await openReport(admin, title);
		await expect(review).toContainText('Reported');
		await expect(review).toContainText('1 report: Scam or misleading (1)');
		await expect(review.getByRole('button', { name: 'Keep it' })).toBeVisible();
		await admin.goto('/admin');
		await admin
			.getByRole('navigation', { name: 'Publishers' })
			.getByRole('button', { name: shop })
			.click();
		await expect(admin.getByRole('heading', { level: 2, name: shop })).toBeVisible();
		await expect(
			admin
				.getByRole('region', { name: 'Promotions' })
				.getByRole('listitem')
				.filter({ hasText: title })
		).toContainText('1 report');
		await admin.getByRole('button', { name: `Take down ${title}` }).click();
		const reason = admin.getByRole('dialog', { name: `Take down “${title}”?` });
		await reason.getByRole('combobox', { name: 'Reason' }).click();
		await admin.getByRole('option', { name: 'Harmful or unsafe content' }).click();
		await reason.getByRole('button', { name: 'Take down', exact: true }).click();
		await expect(reason).toBeHidden();
		takenDown = true;
		await expect(subscriber.getByText(/It was removed by Unicorn Email’s admins/)).toBeVisible();
		await expect(readerFrame).toHaveCount(0);
		for (const folder of ['favorites', 'archive']) {
			await subscriber.goto(`/inbox?folder=${folder}`);
			// Loaded once it shows a row or says it is empty.
			await expect(
				subscriber
					.locator('[data-row-open]')
					.filter({ visible: true })
					.first()
					.or(subscriber.getByText(/^(No favorites yet|Nothing archived)$/))
			).toBeVisible();
			await expect(row).toHaveCount(0);
		}

		// Restored, it is back where the subscriber left it, favorited.
		await restore(admin, title);
		takenDown = false;
		await subscriber.goto('/inbox?folder=favorites');
		await expect(row).toBeVisible();

		// Restoring it brought its report back to the queue: keeping it settles that.
		await settleReport(admin, title);
		reported = false;
	} finally {
		if (takenDown && admin) await restore(admin, title);
		// Unfollow, so the next run follows again.
		if (following) await unfollow(subscriber);
		// Never leave a run's promotion public.
		if (isPublic) await makeSubscribersOnly(designer, title);
		// Nor its report waiting, wherever the run stopped.
		if (reported) {
			admin ??= await signedIn(browser, 'admin');
			await settleReport(admin, title);
		}
		await admin?.context().close();
		await designer.context().close();
		await subscriber.context().close();
	}
});
