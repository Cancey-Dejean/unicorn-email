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

// Uploads source maps when these are set, as on Vercel, so Sentry shows readable stack traces.
export default withSentryConfig(nextConfig, {
	org: process.env.SENTRY_ORG,
	project: process.env.SENTRY_PROJECT,
	authToken: process.env.SENTRY_AUTH_TOKEN,
	silent: !process.env.CI,
	telemetry: false
});
