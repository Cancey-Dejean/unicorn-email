import { env } from '$env/dynamic/public';

/**
 * True once the Clerk and Convex public keys are set (see .env.example). Until then the app
 * renders without auth so the design prototype at /design keeps working; issue 33 makes the
 * keys required.
 */
export const authConfigured = Boolean(env.PUBLIC_CLERK_PUBLISHABLE_KEY && env.PUBLIC_CONVEX_URL);
