<!--
	Spike for ADR-001: sign in with Clerk, then ask Convex who it thinks you are.
	Removed once the real route groups exist (issue 33).
-->
<script lang="ts">
	import { env } from '$env/dynamic/public';
	import Handshake from './handshake.svelte';

	const configured = Boolean(env.PUBLIC_CLERK_PUBLISHABLE_KEY && env.PUBLIC_CONVEX_URL);
</script>

<svelte:head><title>Auth handshake spike</title></svelte:head>

<main class="mx-auto grid max-w-xl gap-6 p-6">
	<h1 class="text-xl font-semibold">Clerk → Convex handshake</h1>
	{#if configured}
		<Handshake />
	{:else}
		<p class="text-muted-foreground">
			Clerk and Convex are not configured. Copy <code>.env.example</code> to
			<code>.env.local</code> and fill it in.
		</p>
	{/if}
</main>
