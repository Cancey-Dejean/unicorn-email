import { defineConfig, devices } from '@playwright/test';

// Locally the keys come from .env.local, as they do for Next. In CI they come from the job.
try {
	process.loadEnvFile('.env.local');
} catch {
	// No .env.local: CI, or a checkout without keys.
}

const port = 5180;

/**
 * Smoke tests (issue 35). `signed-out` needs only the app. `personas`, `inbox` (issue 38),
 * `publishers` (issue 135), `studio` (issues 42 and 140), `core-flow` (issue 52), `admin`
 * (issue 53), `public-pages` (issue 168), `account` (issue 57) and `a11y` (issue 58) sign in as the people `vp run seed` creates, so
 * they need real Clerk development keys and a seeded Convex deployment.
 */
export default defineConfig({
	testDir: './e2e',
	forbidOnly: Boolean(process.env.CI),
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? 'github' : 'list',
	use: {
		baseURL: `http://localhost:${port}`,
		trace: 'retain-on-failure',
		// The app's service worker (public/sw.js, issue 73) puts pages under its control, and
		// Playwright's request routing doesn't reliably see requests from those pages. Clerk's
		// testing token and some tests rely on routing, and none of these tests cover offline.
		serviceWorkers: 'block',
		// Clerk's bot protection probes client.protect.clerk.com on unusual ports from the browser,
		// and those requests never finish, so pages never go network-idle. The tests sign in with
		// Clerk testing tokens, which skip bot protection, so the probe is made to fail at once.
		launchOptions: {
			args: ['--host-resolver-rules=MAP *.client.protect.clerk.com ~NOTFOUND']
		}
	},
	projects: [
		{ name: 'signed-out', testMatch: 'signed-out.spec.ts', use: devices['Desktop Chrome'] },
		{ name: 'clerk-setup', testMatch: 'clerk.setup.ts' },
		{
			name: 'personas',
			testMatch: 'personas.spec.ts',
			dependencies: ['clerk-setup'],
			use: devices['Desktop Chrome']
		},
		{
			name: 'inbox',
			testMatch: 'inbox.spec.ts',
			dependencies: ['clerk-setup'],
			use: devices['Desktop Chrome']
		},
		{
			name: 'publishers',
			testMatch: 'publishers.spec.ts',
			dependencies: ['clerk-setup'],
			use: devices['Desktop Chrome']
		},
		{
			name: 'studio',
			testMatch: 'studio.spec.ts',
			dependencies: ['clerk-setup'],
			use: devices['Desktop Chrome']
		},
		{
			name: 'admin',
			testMatch: 'admin.spec.ts',
			dependencies: ['clerk-setup'],
			use: devices['Desktop Chrome']
		},
		{
			name: 'public-pages',
			testMatch: 'public-pages.spec.ts',
			dependencies: ['clerk-setup'],
			use: devices['Desktop Chrome']
		},
		{
			name: 'account',
			testMatch: 'account.spec.ts',
			dependencies: ['clerk-setup'],
			use: devices['Desktop Chrome']
		},
		{
			name: 'a11y',
			testMatch: 'a11y.spec.ts',
			dependencies: ['clerk-setup'],
			use: devices['Desktop Chrome']
		},
		{
			name: 'core-flow',
			testMatch: 'core-flow.spec.ts',
			dependencies: ['clerk-setup'],
			use: devices['Desktop Chrome']
		}
	],
	// A production build, so the smoke test sees what ships. Reuses one you already started.
	webServer: {
		command: `vp run build && vp run start --port ${port}`,
		url: `http://localhost:${port}`,
		reuseExistingServer: !process.env.CI,
		timeout: 180_000
	}
});
