import { Webhook } from 'svix';

/** The part of Clerk's `UserJSON` webhook payload the `users` table mirrors. */
export type ClerkUser = {
	id: string;
	first_name: string | null;
	last_name: string | null;
	username: string | null;
	image_url: string;
	primary_email_address_id: string | null;
	email_addresses: { id: string; email_address: string }[];
};

/** A Clerk webhook event. `data` is a `ClerkUser` for the `user.*` events this app handles. */
export type ClerkEvent = { type: string; data: ClerkUser };

/**
 * The event in a Clerk webhook request, or null when its Svix signature is missing, invalid or
 * too old. `secret` is the endpoint's signing secret (`whsec_…`) from the Clerk dashboard.
 */
export async function verifyClerkWebhook(
	request: Request,
	secret: string
): Promise<ClerkEvent | null> {
	const payload = await request.text();
	const headers = {
		'svix-id': request.headers.get('svix-id') ?? '',
		'svix-timestamp': request.headers.get('svix-timestamp') ?? '',
		'svix-signature': request.headers.get('svix-signature') ?? ''
	};
	try {
		// Throws unless the signature matches; svix 2 returns nothing, so the payload is parsed here.
		new Webhook(secret).verify(payload, headers);
	} catch {
		return null;
	}
	return JSON.parse(payload) as ClerkEvent;
}

/** The profile fields of a `users` row, from a Clerk user. Empty values are left out. */
export function profileFromClerk(user: ClerkUser) {
	const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ');
	const email = user.email_addresses.find((e) => e.id === user.primary_email_address_id);
	return {
		email: email?.email_address,
		name: fullName || user.username || undefined,
		imageUrl: user.image_url || undefined
	};
}

/**
 * The `tokenIdentifier` Convex will give this Clerk user's tokens: the issuer (the Clerk Frontend
 * API URL in `CLERK_JWT_ISSUER_DOMAIN`), a pipe, then the Clerk user ID.
 */
export function tokenIdentifierFor(clerkId: string, issuer: string) {
	return `${issuer.replace(/\/+$/, '')}|${clerkId}`;
}
