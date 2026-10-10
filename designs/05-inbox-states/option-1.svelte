<!--
	05 Empty, loading and error states · Option 1: Icon, one line, one action

	Mobbin references (researched through the Mobbin MCP):
	- Instagram — https://mobbin.com/screens/a0e4ba1d-595a-4943-81d4-0e857fb4fa6e
	  Taken: a centred icon, a short title, one line of help and a single button.
	- Skiff — https://mobbin.com/screens/f7e56d77-8f37-4741-8f7b-9fa1b2c0ddf4
	  Taken: errors use the same centred layout, with a primary action and a quieter second one.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import InboxShell from '$designs/02-inbox/parts/inbox-shell.svelte';
	import ReaderChrome from './parts/reader-chrome.svelte';
	import ReaderSkeleton from './parts/reader-skeleton.svelte';
	import SkeletonTable from './parts/skeleton-table.svelte';
	import StatePicker from './parts/state-picker.svelte';
	import { states } from './parts/states';

	// ?state=<key> opens a specific state, so each one can be linked to.
	let key = $state(page.url.searchParams.get('state') ?? 'inbox-empty');
	const current = $derived(states.find((s) => s.key === key) ?? states[0]);
</script>

{#snippet message()}
	<Empty.Root class="h-full" role={current.kind === 'error' ? 'alert' : undefined}>
		<Empty.Header>
			<Empty.Media variant="icon"><current.icon /></Empty.Media>
			<Empty.Title>{current.title}</Empty.Title>
			<Empty.Description>{current.description}</Empty.Description>
		</Empty.Header>
		<Empty.Content>
			<Button>{current.action}</Button>
			{#if current.secondary}<Button variant="link">{current.secondary}</Button>{/if}
		</Empty.Content>
	</Empty.Root>
{/snippet}

{#if current.area === 'inbox'}
	<InboxShell>
		{#snippet actions()}<StatePicker bind:value={key} />{/snippet}
		<div class="min-h-0 flex-1 overflow-y-auto">
			{#if current.kind === 'loading'}<SkeletonTable />{:else}{@render message()}{/if}
		</div>
	</InboxShell>
{:else}
	<ReaderChrome loading={current.kind === 'loading'}>
		{#snippet controls()}<StatePicker bind:value={key} />{/snippet}
		{#if current.kind === 'loading'}<ReaderSkeleton />{:else}{@render message()}{/if}
	</ReaderChrome>
{/if}
