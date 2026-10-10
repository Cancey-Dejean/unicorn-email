<!--
	04 Search, subscriptions and discover · Option 2: Command palette, table, featured banners

	Mobbin references (researched through the Mobbin MCP):
	- Vapi — https://mobbin.com/screens/593d7acd-2e16-4365-bcd6-02ce52f48f3b
	  Taken: search as a command palette over the page, results grouped under headings.
	- Proton — https://mobbin.com/screens/cc534947-6feb-48d4-8128-bd982d353602
	  Taken: subscriptions as one dense settings list with how often each one sends.
	- Ghost — https://mobbin.com/screens/4fec3d09-bcaf-430e-8a46-fe488ed2eb51
	  Taken: discover as large featured cards led by artwork, with audience size at the bottom.
-->
<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Command from '$lib/components/ui/command/index.js';
	import { ScrollArea } from '$lib/components/ui/scroll-area/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import { deliveries } from '$designs/mock/data';
	import InboxShell from '$designs/02-inbox/parts/inbox-shell.svelte';
	import ConfirmDialog from './parts/confirm-dialog.svelte';
	import PublisherAvatar from './parts/publisher-avatar.svelte';
	import {
		PublishersState,
		followConsent,
		followerCount,
		type Surface
	} from './parts/publishers-state.svelte';
	import ResultRows from './parts/result-rows.svelte';
	import SurfaceTabs from './parts/surface-tabs.svelte';

	const publishers = new PublishersState();

	let surface = $state<Surface>('search');
	let paletteOpen = $state(true);
	const titles: Record<Surface, string> = {
		search: 'Inbox',
		subscriptions: 'Subscriptions',
		discover: 'Discover'
	};
</script>

<InboxShell title={titles[surface]}>
	{#snippet actions()}
		<Button
			variant="outline"
			size="sm"
			class="text-muted-foreground"
			onclick={() => (paletteOpen = true)}
		>
			<SearchIcon /> Search
			<kbd class="rounded border bg-muted px-1 font-sans text-[10px]">⌘K</kbd>
		</Button>
		<SurfaceTabs bind:value={surface} />
	{/snippet}

	{#if surface === 'search'}
		<!-- The inbox stays as it is; search happens in the palette above it. -->
		<ScrollArea class="min-h-0 flex-1"><ResultRows {deliveries} /></ScrollArea>
	{:else if surface === 'subscriptions'}
		<ScrollArea class="min-h-0 flex-1">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head class="pl-4">Publisher</Table.Head>
						<Table.Head class="max-md:hidden">Sends</Table.Head>
						<Table.Head class="max-md:hidden">Last promotion</Table.Head>
						<Table.Head class="text-right max-sm:hidden">Received</Table.Head>
						<Table.Head class="pr-4 text-right"><span class="sr-only">Actions</span></Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each publishers.followed as publisher (publisher.slug)}
						<Table.Row>
							<Table.Cell class="pl-4"
								><PublisherAvatar {publisher} class="size-7" showName /></Table.Cell
							>
							<Table.Cell class="text-muted-foreground max-md:hidden"
								>{publisher.cadence}</Table.Cell
							>
							<Table.Cell class="text-muted-foreground max-md:hidden">
								{publishers.lastReceived(publisher)}
							</Table.Cell>
							<Table.Cell class="text-right tabular-nums max-sm:hidden">
								{publishers.receivedCount(publisher)}
							</Table.Cell>
							<Table.Cell class="pr-4 text-right">
								<Button
									variant="outline"
									size="sm"
									onclick={() => (publishers.confirming = { publisher, action: 'unfollow' })}
								>
									Unfollow
								</Button>
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={5} class="h-24 text-center text-muted-foreground">
								You are not following anyone yet. Find publishers in Discover.
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</ScrollArea>
	{:else}
		<ScrollArea class="min-h-0 flex-1">
			<div class="mx-auto max-w-5xl p-4 lg:p-8">
				<h2 class="text-2xl font-semibold tracking-tight">Featured publishers</h2>
				<ul class="mt-6 grid gap-6 md:grid-cols-2">
					{#each publishers.suggested as publisher (publisher.slug)}
						<li class="overflow-hidden rounded-xl border">
							<div class="{publisher.art} relative h-36">
								<span
									class="absolute bottom-3 left-4 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium"
								>
									{publisher.category}
								</span>
							</div>
							<div class="p-4">
								<h3 class="text-lg"><PublisherAvatar {publisher} class="hidden" showName /></h3>
								<p class="mt-1 text-sm text-muted-foreground">{publisher.description}</p>
								<div class="mt-4 flex items-center justify-between gap-3">
									<span class="text-sm font-medium">{followerCount(publisher)}</span>
									<Button size="sm" onclick={() => publishers.follow(publisher)}>Follow</Button>
								</div>
								<!-- Consent sits beside the button instead of in a dialog. -->
								<p class="mt-3 border-t pt-3 text-xs text-muted-foreground">
									{followConsent(publisher.name)}
								</p>
							</div>
						</li>
					{:else}
						<li class="col-span-full p-10 text-center text-sm text-muted-foreground">
							You follow every featured publisher.
						</li>
					{/each}
				</ul>
			</div>
		</ScrollArea>
	{/if}
</InboxShell>

<Command.Dialog
	bind:open={paletteOpen}
	title="Search"
	description="Search promotions and publishers"
	shouldFilter={false}
>
	<Command.Input placeholder="Search promotions and publishers…" bind:value={publishers.query} />
	<Command.List>
		<Command.Empty>Nothing matches “{publishers.query}”.</Command.Empty>
		{#if publishers.results.length}
			<Command.Group heading="Promotions">
				{#each publishers.results.slice(0, 5) as delivery (delivery.id)}
					<Command.Item value="delivery-{delivery.id}" onSelect={() => (paletteOpen = false)}>
						<PublisherAvatar publisher={delivery.promotion.publisher} class="size-6" />
						<span class="min-w-0 flex-1 truncate">{delivery.title}</span>
						<span class="text-xs text-muted-foreground">{delivery.publisher} · {delivery.date}</span
						>
					</Command.Item>
				{/each}
			</Command.Group>
		{/if}
		{#if publishers.searchPublishers(publishers.query).length}
			<Command.Separator />
			<Command.Group heading="Publishers">
				{#each publishers
					.searchPublishers(publishers.query)
					.slice(0, 5) as publisher (publisher.slug)}
					<Command.Item value="publisher-{publisher.slug}" onSelect={() => (paletteOpen = false)}>
						<PublisherAvatar {publisher} class="size-6" showName />
						<span class="ml-auto text-xs text-muted-foreground">
							{publishers.isFollowing(publisher) ? 'Show only in inbox' : 'Not following'}
						</span>
					</Command.Item>
				{/each}
			</Command.Group>
		{/if}
	</Command.List>
</Command.Dialog>

<ConfirmDialog state={publishers} />
