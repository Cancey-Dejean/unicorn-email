<!--
	Stands in for Clerk's prebuilt <SignIn /> and <SignUp />. Clerk's card is 25rem wide at most
	and shrinks with its container, so this box does the same: whatever holds it must allow a
	full-width child and add its own side padding on phones. The fields here are not real.
-->
<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { cn } from '$lib/utils.js';
	import type { AuthFlow } from './auth-flow.svelte';

	let { flow, class: className }: { flow: AuthFlow; class?: string } = $props();
	const signUp = $derived(flow.stage === 'sign-up');
</script>

<div
	data-slot="clerk-stand-in"
	class={cn('w-full max-w-[25rem] rounded-xl border bg-card text-card-foreground', className)}
>
	<div class="grid gap-6 p-6 sm:p-8">
		<div class="grid gap-1 text-center">
			<h1 class="text-lg font-semibold">
				{signUp ? 'Create your account' : 'Sign in to Email Mark'}
			</h1>
			<p class="text-sm text-muted-foreground">
				{signUp ? 'It takes less than a minute.' : 'Welcome back.'}
			</p>
		</div>
		<Button variant="outline" onclick={() => flow.signedIn()}>Continue with Google</Button>
		<div class="flex items-center gap-3 text-xs text-muted-foreground">
			<span class="h-px flex-1 bg-border"></span>or<span class="h-px flex-1 bg-border"></span>
		</div>
		<form
			class="grid gap-4"
			onsubmit={(event) => {
				event.preventDefault();
				flow.signedIn();
			}}
		>
			<div class="grid gap-2">
				<Label for="email">Email address</Label>
				<Input id="email" type="email" autocomplete="email" />
			</div>
			{#if signUp}
				<div class="grid gap-2">
					<Label for="password">Password</Label>
					<Input id="password" type="password" autocomplete="new-password" />
				</div>
			{/if}
			<Button type="submit">Continue</Button>
		</form>
	</div>
	<div class="grid gap-2 border-t bg-muted/50 p-4 text-center text-sm">
		<p class="text-muted-foreground">
			{signUp ? 'Already have an account?' : 'New to Email Mark?'}
			<button
				class="font-medium text-foreground underline-offset-4 hover:underline"
				onclick={() => (flow.stage = signUp ? 'sign-in' : 'sign-up')}
			>
				{signUp ? 'Sign in' : 'Sign up'}
			</button>
		</p>
		<p class="text-xs text-muted-foreground">Secured by Clerk</p>
	</div>
</div>
