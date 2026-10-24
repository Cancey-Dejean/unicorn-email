/**
 * True once the Clerk and Convex public keys are set (see .env.example). Until then the app
 * renders without auth so pages keep working; issue 33 makes the keys required.
 */
export const authConfigured = Boolean(
	process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.NEXT_PUBLIC_CONVEX_URL
);
