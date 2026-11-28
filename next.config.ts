import { withSentryConfig } from '@sentry/nextjs/config';
import type { NextConfig } from 'next';

// Uploaded assets (issue 46) are served by Convex HTTP actions. The studio shows them through
// next/image, unoptimized: they are already sized for promotions, and nothing should fetch
// publishers' files through the app's server.
const convexSite =
	process.env.NEXT_PUBLIC_CONVEX_SITE_URL ??
	process.env.NEXT_PUBLIC_CONVEX_URL?.replace(/\.convex\.cloud\/?$/, '.convex.site');

const nextConfig: NextConfig = {
	cacheComponents: true,
	// The app worker (issue 73) is checked for updates on every visit, never served stale.
	headers: async () => [
		{
			source: '/sw.js',
			headers: [
				{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
				{ key: 'Content-Type', value: 'application/javascript; charset=utf-8' }
			]
		}
	],
	images: { remotePatterns: convexSite ? [new URL(`${convexSite}/assets/**`)] : [] },
	partialPrefetching: true,
	// Brands replaced Discover (issue 165).
	redirects: async () => [{ source: '/discover', destination: '/brands', permanent: true }],
	reactCompiler: true,
	turbopack: {
		rules: {
			'*.css': {
				loaders: ['@tailwindcss/turbopack'],
				as: '*.css'
			}
		}
	}
};

// Uploads source maps when SENTRY_AUTH_TOKEN is set, as on Vercel, so Sentry shows readable stack
// traces. Locally the token comes from the git-ignored .env.sentry-build-plugin.
export default withSentryConfig(nextConfig, {
	org: 'gardern-east',
	project: 'unicorn-email',
	authToken: process.env.SENTRY_AUTH_TOKEN,
	widenClientFileUpload: true,
	silent: !process.env.CI,
	telemetry: false
});
