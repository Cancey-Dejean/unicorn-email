import type { Handle } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { withClerkHandler } from 'svelte-clerk/server';

const clerk = withClerkHandler();

// Without Clerk keys (see .env.example) requests pass straight through, so the design
// prototype still runs. Issue 33 makes the keys required.
export const handle: Handle = (input) =>
	env.CLERK_SECRET_KEY ? clerk(input) : input.resolve(input.event);
