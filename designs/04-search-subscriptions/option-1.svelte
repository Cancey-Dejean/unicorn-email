<!--
	04 Search, subscriptions and discover · Option 1: Filter chips, toggle list, card grid

	Mobbin references (researched through the Mobbin MCP):
	- Notion Mail — https://mobbin.com/screens/6a74e906-9ac9-49ca-bc5b-a9f614532f3a
	  Taken: active filters shown as removable chips in a row above the list.
	- Amazon — https://mobbin.com/screens/8039c073-9a1d-467f-87d7-2dfeee9a4754
	  Taken: subscriptions as plain rows with frequency and an on / off switch at the end.
	- Kit — https://mobbin.com/screens/87858c1b-f700-4c71-b9d3-967410d553a3
	  Taken: discover as a grid of cards with avatar, name and a short description, filters above.
-->
<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import XIcon from '@lucide/svelte/icons/x';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { ScrollArea } from '$lib/components/ui/scroll-area/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import * as ToggleGroup from '$lib/components/ui/toggle-group/index.js';
	import { allPublishers, publisherCategories } from '$designs/mock/data';
	import InboxShell from '$designs/02-inbox/parts/inbox-shell.svelte';
	import ConfirmDialog from './parts/confirm-dialog.svelte';
	import PublisherAvatar from './parts/publisher-avatar.svelte';
	import {
		PublishersState,
		followerCount,
		unfollowNote,
		type Surface
	} from './parts/publishers-state.svelte';
	import ResultRows from './parts/result-rows.svelte';
	import SurfaceTabs from './parts/surface-tabs.svelte';

	const publishers = new PublishersState();
	publishers.query = 'sale';
	publishers.publisherFilter = 'kiln-ceramics';

	let surface = $state<Surface>('search');
	let category = $state('All');
	const titles: Record<Surface, string> = {
		search: 'Inbox',
		subscriptions: 'Subscriptions',
		discover: 'Discover'
	};
	const filteredPublisher = $derived(
		allPublishers.find((p) => p.slug === publishers.publisherFilter)
	);
	const discoverable = $derived(
		publishers.suggested.filter((p) => category === 'All' || p.category === category)
	);
</script>

<InboxShell title={titles[surface]}>
	{#snippet actions()}<SurfaceTabs bind:value={surface} />{/snippet}

	{#if surface === 'search'}
		<div class="space-y-2 border-b px-4 py-3">
			<div class="relative">
				<SearchIcon
					class="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
				/>
				<Input
					class="pl-8"
					placeholder="Search promotions and publishers"
					aria-label="Search inbox"
					bind:value={publishers.query}
				/>
			</div>
			<div class="flex flex-wrap items-center gap-1.5">
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Button {...props} variant="outline" size="sm" class="border-dashed">
								Publisher <ChevronDownIcon />
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="start" class="w-56">
						{#each publishers.followed as publisher (publisher.slug)}
							<DropdownMenu.Item onclick={() => (publishers.publisherFilter = publisher.slug)}>
								<PublisherAvatar {publisher} class="size-5" />{publisher.name}
							</DropdownMenu.Item>
						{/each}
					</DropdownMenu.Content>
				</DropdownMenu.Root>
				<Button
					variant={publishers.unreadOnly ? 'secondary' : 'outline'}
					size="sm"
					class="border-dashed"
					aria-pressed={publishers.unreadOnly}
					onclick={() => (publishers.unreadOnly = !publishers.unreadOnly)}
				>
					Unread
				</Button>
				{#if filteredPublisher}
					<Badge variant="secondary" class="h-8 gap-1.5 pr-1">
						From: {filteredPublisher.name}
						<Button
							variant="ghost"
							size="icon-sm"
							class="size-6"
							aria-label="Remove publisher filter"
							onclick={() => (publishers.publisherFilter = null)}
						>
							<XIcon />
						</Button>
					</Badge>
				{/if}
				{#if publishers.hasFilters}
					<Button variant="ghost" size="sm" onclick={() => publishers.clearFilters()}
						>Clear all</Button
					>
				{/if}
				<span class="ml-auto text-sm text-muted-foreground" aria-live="polite">
					{publishers.results.length}
					{publishers.results.length === 1 ? 'result' : 'results'}
				</span>
			</div>
		</div>
		<ScrollArea class="min-h-0 flex-1"><ResultRows deliveries={publishers.results} /></ScrollArea>
	{:else if surface === 'subscriptions'}
		<div class="min-h-0 flex-1 overflow-y-auto">
			<div class="mx-auto max-w-3xl px-4 py-8">
				<h2 class="text-lg font-semibold">Publishers you follow</h2>
				<p class="mt-1 text-sm text-muted-foreground">{unfollowNote}</p>
				<ul class="mt-6 divide-y rounded-lg border">
					{#each allPublishers.filter((p) => publishers.followed.includes(p) || publishers.receivedCount(p) > 0) as publisher (publisher.slug)}
						<li class="flex items-center gap-3 p-3">
							<PublisherAvatar {publisher} class="size-10" />
							<div class="min-w-0 flex-1 text-sm">
								<PublisherAvatar {publisher} class="hidden" showName />
								<p class="truncate text-muted-foreground">
									{publisher.cadence} · last promotion {publishers.lastReceived(publisher)}
								</p>
							</div>
							<span class="text-sm text-muted-foreground max-sm:sr-only">
								{publishers.isFollowing(publisher) ? 'Following' : 'Not following'}
							</span>
							<Switch
								checked={publishers.isFollowing(publisher)}
								onCheckedChange={(checked) =>
									checked ? publishers.follow(publisher) : publishers.unfollow(publisher)}
								aria-label="Follow {publisher.name}"
							/>
						</li>
					{/each}
				</ul>
			</div>
		</div>
	{:else}
		<div class="min-h-0 flex-1 overflow-y-auto">
			<div class="p-4 lg:p-6">
				<ToggleGroup.Root
					type="single"
					variant="outline"
					size="sm"
					value={category}
					onValueChange={(value) => value && (category = value)}
					aria-label="Category"
					class="flex-wrap"
				>
					{#each ['All', ...publisherCategories] as option (option)}
						<ToggleGroup.Item value={option}>{option}</ToggleGroup.Item>
					{/each}
				</ToggleGroup.Root>
				<ul class="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
					{#each discoverable as publisher (publisher.slug)}
						<li>
							<Card.Root class="h-full">
								<Card.Header>
									<PublisherAvatar {publisher} class="size-12" />
									<Card.Title class="mt-2"
										><PublisherAvatar {publisher} class="hidden" showName /></Card.Title
									>
									<Card.Description>{publisher.description}</Card.Description>
								</Card.Header>
								<Card.Footer class="mt-auto justify-between gap-2">
									<span class="text-xs text-muted-foreground">
										{publisher.category} · {followerCount(publisher)}
									</span>
									<Button
										size="sm"
										onclick={() => (publishers.confirming = { publisher, action: 'follow' })}
									>
										Follow
									</Button>
								</Card.Footer>
							</Card.Root>
						</li>
					{:else}
						<li class="col-span-full p-10 text-center text-sm text-muted-foreground">
							You follow every publisher in this category.
						</li>
					{/each}
				</ul>
			</div>
		</div>
	{/if}
</InboxShell>

<ConfirmDialog state={publishers} />
