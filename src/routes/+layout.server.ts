import { env } from '$env/dynamic/private';
import { buildClerkProps } from 'svelte-clerk/server';
import type { LayoutServerLoad } from './$types';

// Passes the server's view of the session to ClerkProvider so the first render already knows it.
export const load: LayoutServerLoad = ({ locals }) =>
	env.CLERK_SECRET_KEY ? { ...buildClerkProps(locals.auth()) } : {};
