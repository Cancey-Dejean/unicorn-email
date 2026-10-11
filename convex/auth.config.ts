import type { AuthConfig } from 'convex/server';

// Convex accepts session tokens issued by Clerk for the `convex` JWT template.
// CLERK_JWT_ISSUER_DOMAIN is the Clerk Frontend API URL, set on the Convex deployment.
export default {
	providers: [
		{
			domain: process.env.CLERK_JWT_ISSUER_DOMAIN!,
			applicationID: 'convex'
		}
	]
} satisfies AuthConfig;
