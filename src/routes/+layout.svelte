<script lang="ts">
	import '../styles/globals.css';
	import { env } from '$env/dynamic/public';
	import favicon from '$lib/assets/favicon.svg';
	import ConvexClerk from '$lib/components/providers/convex-clerk.svelte';
	import { ClerkProvider } from 'svelte-clerk/client';

	let { children } = $props();

	// Until Clerk and Convex are configured (see .env.example) the app renders without them, so
	// the design prototype at /design keeps working. Issue 33 makes the keys required.
	const configured = Boolean(env.PUBLIC_CLERK_PUBLISHABLE_KEY && env.PUBLIC_CONVEX_URL);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{#if configured}
	<ClerkProvider publishableKey={env.PUBLIC_CLERK_PUBLISHABLE_KEY}>
		<ConvexClerk url={env.PUBLIC_CONVEX_URL!}>
			{@render children?.()}
		</ConvexClerk>
	</ClerkProvider>
{:else}
	{@render children?.()}
{/if}
