<!-- Placeholder landing until the persona redirects exist (issue 33). -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import Brand from '$lib/components/brand.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import { authConfigured } from '$lib/config.js';
	import Account from './account.svelte';
</script>

<svelte:head><title>Email Mark</title></svelte:head>

<main class="flex min-h-svh flex-col items-center justify-center gap-6 p-4">
	<Brand />
	{#if authConfigured}
		<Account />
	{:else}
		<p class="text-sm text-muted-foreground">Sign-in is not configured yet.</p>
	{/if}
	<Button variant="link" href={resolve('/design')}>Design prototype</Button>
</main>
