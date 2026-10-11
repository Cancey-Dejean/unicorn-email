<script lang="ts">
	import '../styles/globals.css';
	import { env } from '$env/dynamic/public';
	import { authConfigured } from '$lib/config.js';
	import favicon from '$lib/assets/favicon.svg';
	import ConvexClerk from '$lib/components/providers/convex-clerk.svelte';
	import { ClerkProvider } from 'svelte-clerk/client';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{#if authConfigured}
	<ClerkProvider publishableKey={env.PUBLIC_CLERK_PUBLISHABLE_KEY}>
		<ConvexClerk url={env.PUBLIC_CONVEX_URL!}>
			{@render children?.()}
		</ConvexClerk>
	</ClerkProvider>
{:else}
	{@render children?.()}
{/if}
