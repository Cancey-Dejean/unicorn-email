<!--
	Creates the app's one Convex client and feeds it Clerk session tokens (ADR-001).
	Must render inside <ClerkProvider>: it reads Clerk's context.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setupAuth, setupConvex } from 'convex-svelte';
	import { useClerkContext } from 'svelte-clerk/client';

	let { url, children }: { url: string; children: Snippet } = $props();

	// Not destructured: the context is reactive.
	const clerk = useClerkContext();

	// The deployment URL never changes at runtime, so reading the prop once is intended.
	// svelte-ignore state_referenced_locally
	setupConvex(url);
	setupAuth(() => ({
		isLoading: !clerk.isLoaded,
		isAuthenticated: !!clerk.session,
		fetchAccessToken: async ({ forceRefreshToken }) =>
			(await clerk.session?.getToken({ template: 'convex', skipCache: forceRefreshToken })) ?? null
	}));
</script>

{@render children()}
