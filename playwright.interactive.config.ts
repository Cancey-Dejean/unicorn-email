import { defineConfig, devices } from '@playwright/test';

/**
 * The interactive runtime's browser tests (ADR-004, issue 76): the real frames document, CSP and
 * sandbox, served by `handleFrameRequest` through request routing, inside a parent page that
 * frames it. They need no app, no Convex and no keys, and reach no network: every request is
 * answered by the test, and any it doesn't expect fails it. Run with `vp run test:interactive`.
 */
export default defineConfig({
	testDir: './e2e/interactive',
	forbidOnly: Boolean(process.env.CI),
	reporter: process.env.CI ? 'github' : 'list',
	use: { trace: 'retain-on-failure' },
	projects: [
		{ name: 'chromium', use: devices['Desktop Chrome'] },
		{ name: 'firefox', use: devices['Desktop Firefox'] },
		{ name: 'webkit', use: devices['Desktop Safari'] }
	]
});
