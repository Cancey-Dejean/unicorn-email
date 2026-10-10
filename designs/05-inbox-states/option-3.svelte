<!--
	05 Empty, loading and error states · Option 3: Stay in place

	Mobbin references (researched through the Mobbin MCP):
	- Pin — https://mobbin.com/screens/98cd8c88-3c85-4adc-9135-decb672479c9
	  Taken: the message sits top left where the content would start, title then explanation then
	  one action, instead of floating in the centre.
	- Front — https://mobbin.com/screens/3d94bfd1-8132-4d90-94dc-7b3b05be77bb
	  Taken: the surrounding structure (tabs, columns) stays visible while a pane is empty.
	- Typeform — https://mobbin.com/screens/5794c9e8-ca65-40a4-b2d3-8ed618245921
	  Taken: errors are left-aligned with Retry and a second way forward side by side.
-->
<script lang="ts">
	import { page } from '$app/state';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import InboxShell from '$designs/02-inbox/parts/inbox-shell.svelte';
	import ReaderChrome from './parts/reader-chrome.svelte';
	import ReaderSkeleton from './parts/reader-skeleton.svelte';
	import SkeletonTable from './parts/skeleton-table.svelte';
	import StatePicker from './parts/state-picker.svelte';
	import { states } from './parts/states';

	// ?state=<key> opens a specific state, so each one can be linked to.
	let key = $state(page.url.searchParams.get('state') ?? 'inbox-empty');
	const current = $derived(states.find((s) => s.key === key) ?? states[0]);
	const folder = $derived(current.key === 'folder-empty' ? 'favorites' : 'inbox');
</script>

<!-- Errors are a banner at the top of the area; what was there stays underneath, dimmed. -->
{#snippet banner()}
	<Alert.Root variant="destructive" class="rounded-none border-x-0 border-t-0">
		<current.icon />
		<Alert.Title>{current.title}</Alert.Title>
		<Alert.Description>{current.description}</Alert.Description>
		<Alert.Action class="flex gap-2">
			{#if current.secondary}<Button variant="ghost" size="sm">{current.secondary}</Button>{/if}
			<Button variant="outline" size="sm">{current.action}</Button>
		</Alert.Action>
	</Alert.Root>
{/snippet}

{#if current.area === 'inbox'}
	<InboxShell>
		{#snippet actions()}<StatePicker bind:value={key} />{/snippet}

		<!-- Folder tabs and column headings never go away. -->
		<div class="flex h-12 shrink-0 items-center border-b px-4">
			<Tabs.Root value={folder}>
				<Tabs.List aria-label="Folders">
					<Tabs.Trigger value="inbox">Inbox</Tabs.Trigger>
					<Tabs.Trigger value="unread">Unread</Tabs.Trigger>
					<Tabs.Trigger value="favorites">Favorites</Tabs.Trigger>
					<Tabs.Trigger value="archive">Archive</Tabs.Trigger>
				</Tabs.List>
			</Tabs.Root>
		</div>

		<div class="min-h-0 flex-1 overflow-y-auto">
			{#if current.kind === 'error'}
				{@render banner()}
				<div class="opacity-40"><SkeletonTable rows={5} /></div>
			{:else if current.kind === 'loading'}
				<SkeletonTable />
			{:else}
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head class="w-10 pl-4"></Table.Head>
							<Table.Head class="hidden w-56 md:table-cell">Publisher</Table.Head>
							<Table.Head>Promotion</Table.Head>
							<Table.Head class="hidden w-28 pr-4 text-right md:table-cell">Received</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						<Table.Row class="hover:bg-transparent">
							<Table.Cell colspan={4} class="p-6 whitespace-normal md:pl-14">
								<h2 class="text-base font-medium">{current.title}</h2>
								<p class="mt-1 max-w-md text-muted-foreground">{current.description}</p>
								<Button variant="outline" size="sm" class="mt-4">{current.action}</Button>
							</Table.Cell>
						</Table.Row>
					</Table.Body>
				</Table.Root>
			{/if}
		</div>
	</InboxShell>
{:else}
	<ReaderChrome loading={current.kind === 'loading'}>
		{#snippet controls()}<StatePicker bind:value={key} />{/snippet}
		{#if current.kind === 'error'}{@render banner()}{/if}
		<div class={current.kind === 'error' ? 'opacity-40' : ''}><ReaderSkeleton /></div>
	</ReaderChrome>
{/if}
