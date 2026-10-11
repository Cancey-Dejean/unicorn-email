<!--
	Spike for ADR-001: sign in with Clerk, then ask Convex who it thinks you are.
	Removed once the real route groups exist (issue 33).
-->
<script lang="ts">
	import { authConfigured } from '$lib/config.js';
	import Handshake from './handshake.svelte';
</script>

<svelte:head><title>Auth handshake spike</title></svelte:head>

<main class="mx-auto grid max-w-xl gap-6 p-6">
	<h1 class="text-xl font-semibold">Clerk → Convex handshake</h1>
	{#if authConfigured}
		<Handshake />
	{:else}
		<p class="text-muted-foreground">
			Clerk and Convex are not configured. Copy <code>.env.example</code> to
			<code>.env.local</code> and fill it in.
		</p>
	{/if}
</main>
