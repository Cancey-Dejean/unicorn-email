<script lang="ts">
	import { resolve } from '$app/paths';
	import { SignOutButton, useClerkContext } from 'svelte-clerk/client';
	import { Button } from '$lib/components/ui/button/index.js';

	// Not destructured: the context is reactive.
	const clerk = useClerkContext();
	const email = $derived(clerk.user?.primaryEmailAddress?.emailAddress);
</script>

{#if !clerk.isLoaded}
	<p class="text-sm text-muted-foreground" role="status">Loading…</p>
{:else if clerk.auth.userId}
	<p class="text-sm">Signed in{email ? ` as ${email}` : ''}</p>
	<SignOutButton><Button variant="outline">Sign out</Button></SignOutButton>
{:else}
	<div class="flex gap-2">
		<Button href={resolve('/(auth)/sign-in/[...rest]', { rest: '' })}>Sign in</Button>
		<Button variant="outline" href={resolve('/(auth)/sign-up/[...rest]', { rest: '' })}
			>Sign up</Button
		>
	</div>
{/if}
