<!--
	Sign-in and sign-up: a muted page, the name above, Clerk's own card straight on the canvas.
	Approved design: designs/10-auth-onboarding/option-3.svelte.
-->
<script lang="ts">
	import Brand from '$lib/components/brand.svelte';
	import { authConfigured } from '$lib/config.js';

	let { children } = $props();
</script>

<div class="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-4 py-10">
	<Brand />
	{#if authConfigured}
		{@render children()}
	{:else}
		<p class="max-w-sm text-center text-sm text-muted-foreground">
			Sign-in is not configured. Copy <code>.env.example</code> to <code>.env.local</code> and fill it
			in.
		</p>
	{/if}
</div>
