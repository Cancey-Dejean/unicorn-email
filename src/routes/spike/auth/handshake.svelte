<script lang="ts">
	import { useAuth, useQuery } from 'convex-svelte';
	import { SignInButton, SignOutButton, useClerkContext } from 'svelte-clerk/client';
	import { Button } from '$lib/components/ui/button/index.js';
	import { api } from '../../../../convex/_generated/api';

	const clerk = useClerkContext();
	const auth = useAuth();
	const identity = useQuery(api.whoami.get, () => (auth.isAuthenticated ? {} : 'skip'));
</script>

<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
	<dt class="text-muted-foreground">Clerk</dt>
	<dd>
		{#if !clerk.isLoaded}Loading{:else if clerk.auth.userId}Signed in as {clerk.auth
				.userId}{:else}Signed out{/if}
	</dd>
	<dt class="text-muted-foreground">Convex</dt>
	<dd>
		{#if auth.isLoading}Checking{:else if auth.isAuthenticated}Token accepted{:else}No token{/if}
	</dd>
</dl>

{#if clerk.isLoaded && !clerk.auth.userId}
	<SignInButton><Button>Sign in</Button></SignInButton>
{:else if clerk.auth.userId}
	<SignOutButton><Button variant="outline">Sign out</Button></SignOutButton>
{/if}

{#if identity.error}
	<p role="alert" class="text-sm text-destructive">{identity.error.message}</p>
{:else if identity.data}
	<section class="grid gap-2">
		<h2 class="text-sm font-medium">Identity Convex sees</h2>
		<pre class="overflow-x-auto rounded-lg border bg-muted p-3 text-xs">{JSON.stringify(
				identity.data,
				null,
				2
			)}</pre>
	</section>
{/if}
