import { clerkSetup } from '@clerk/testing/playwright';
import { test as setup } from '@playwright/test';

// Gets a Clerk testing token so sign-in isn't blocked as bot traffic. Needs CLERK_SECRET_KEY.
setup.describe.configure({ mode: 'serial' });

setup('Clerk testing token', async () => {
	await clerkSetup();
});
