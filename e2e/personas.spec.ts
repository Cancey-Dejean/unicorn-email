import { clerk } from '@clerk/testing/playwright';
import { expect, test } from '@playwright/test';
import { seedPeople, type SeedPerson } from '../convex/lib/seedData';

// One seeded person per persona (`vp run seed`): where `/` lands them, and the areas they may
// not open, which send them back to that landing page.
const cases: { person: SeedPerson; landing: string; heading: string; denied: string[] }[] = [
	{ person: 'admin', landing: '/admin', heading: 'Publishers', denied: ['/studio'] },
	{ person: 'alderOakDesigner', landing: '/studio', heading: 'Dashboard', denied: ['/admin'] },
	{ person: 'subscriberOne', landing: '/inbox', heading: 'Inbox', denied: ['/studio', '/admin'] }
];

for (const { person, landing, heading, denied } of cases) {
	test(`${person} lands on ${landing} and is kept out of ${denied.join(' and ')}`, async ({
		page
	}) => {
		// Clerk has to load on a public page before it can sign in.
		await page.goto('/');
		await clerk.signIn({ page, emailAddress: seedPeople[person].email });

		// Signing in can already be sending the page on, which cancels a load started meanwhile.
		await expect(() => page.goto('/')).toPass({ timeout: 15_000 });
		await expect(page).toHaveURL(landing);
		await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();

		for (const path of denied) {
			await page.goto(path);
			await expect(page).toHaveURL(landing);
		}

		// Everyone signed in is also a subscriber.
		await page.goto('/inbox');
		await expect(page.getByRole('heading', { level: 1, name: 'Inbox' })).toBeVisible();
	});
}
