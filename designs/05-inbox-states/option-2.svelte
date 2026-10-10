<!--
	05 Empty, loading and error states · Option 2: Suggest the next step

	Mobbin references (researched through the Mobbin MCP):
	- GoFundMe — https://mobbin.com/screens/90bfbd85-1a4a-44a4-99f3-c3b32ea814d0
	  Taken: the empty state is followed straight away by a "Suggested for you" list with Follow
	  buttons, so the fix is on the same screen.
	- Curater — https://mobbin.com/screens/c35ff1b5-2d0c-4504-ae84-1f954dbae662
	  Taken: icon, title and explanation above the suggestions.
	- PayPal — https://mobbin.com/screens/71044211-2f4a-4b72-a66f-867a5ea94b35
	  Taken: errors say it happens sometimes and include a reference to quote to support.
-->
<script lang="ts">
	import { page } from '$app/state';
	import StarIcon from '@lucide/svelte/icons/star';
	import XIcon from '@lucide/svelte/icons/x';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import { suggestedPublishers } from '$designs/mock/data';
	import InboxShell from '$designs/02-inbox/parts/inbox-shell.svelte';
	import PublisherAvatar from '$designs/04-search-subscriptions/parts/publisher-avatar.svelte';
	import { followerCount } from '$designs/04-search-subscriptions/parts/publishers-state.svelte';
	import ReaderChrome from './parts/reader-chrome.svelte';
	import ReaderSkeleton from './parts/reader-skeleton.svelte';
	import SkeletonTable from './parts/skeleton-table.svelte';
	import StatePicker from './parts/state-picker.svelte';
	import { folderVariants, states } from './parts/states';

	// ?state=<key> opens a specific state, so each one can be linked to.
	let key = $state(page.url.searchParams.get('state') ?? 'inbox-empty');
	const current = $derived(states.find((s) => s.key === key) ?? states[0]);
</script>

{#snippet heading()}
	<Empty.Header>
		<Empty.Media variant="icon"><current.icon /></Empty.Media>
		<Empty.Title>{current.title}</Empty.Title>
		<Empty.Description>{current.description}</Empty.Description>
	</Empty.Header>
{/snippet}

{#snippet message()}
	<Empty.Root class="mx-auto max-w-xl">
		{@render heading()}
		<Empty.Content class="max-w-none">
			{#if current.key === 'inbox-empty'}
				<!-- The way out of an empty inbox is on the same screen. -->
				<div class="w-full text-left">
					<h3 class="text-sm font-medium">Suggested for you</h3>
					<ul class="mt-2 divide-y rounded-lg border">
						{#each suggestedPublishers.slice(0, 4) as publisher (publisher.slug)}
							<li class="flex items-center gap-3 p-3 text-sm">
								<PublisherAvatar {publisher} class="size-9" />
								<div class="min-w-0 flex-1">
									<PublisherAvatar {publisher} class="hidden" showName />
									<p class="truncate text-muted-foreground">
										{publisher.category} · {followerCount(publisher)}
									</p>
								</div>
								<Button variant="outline" size="sm">Follow</Button>
							</li>
						{/each}
					</ul>
				</div>
				<Button variant="link">See all publishers in Discover</Button>
			{:else if current.key === 'folder-empty'}
				<!-- Shows where the action lives instead of only naming it. -->
				<div
					class="flex w-full items-center gap-3 rounded-lg border border-dashed p-3 text-left text-sm"
				>
					<StarIcon class="size-4 shrink-0 fill-amber-500 text-amber-500" />
					<span class="text-muted-foreground">
						Use the star at the end of any row, or Favorite when a promotion is open.
					</span>
				</div>
				<Button variant="outline">{current.action}</Button>
				<p class="text-xs text-muted-foreground">
					Other folders: {folderVariants.map((v) => `${v.folder} — “${v.title}”`).join(' · ')}
				</p>
			{:else if current.key === 'no-results'}
				<!-- Each thing narrowing the search can be removed on its own. -->
				<div class="flex flex-wrap justify-center gap-2">
					<Button variant="outline" size="sm">Search for “oak table” instead</Button>
					<Badge variant="secondary" class="h-8 gap-1">
						From: Kiln Ceramics <XIcon class="size-3" />
					</Badge>
					<Badge variant="secondary" class="h-8 gap-1">Unread <XIcon class="size-3" /></Badge>
				</div>
				<Button>{current.action}</Button>
			{:else}
				<div class="flex flex-wrap justify-center gap-2">
					<Button>{current.action}</Button>
					{#if current.secondary}<Button variant="outline">{current.secondary}</Button>{/if}
				</div>
				{#if current.key !== 'reader-unavailable'}
					<Alert.Root class="text-left">
						<Alert.Title>This happens sometimes</Alert.Title>
						<Alert.Description>
							If it keeps happening, tell support and quote reference
							<code class="font-mono">EM-7F3A-20261010</code>.
						</Alert.Description>
					</Alert.Root>
				{:else}
					<p class="text-xs text-muted-foreground">
						Removed on Oct 9. Other promotions from this publisher are not affected.
					</p>
				{/if}
			{/if}
		</Empty.Content>
	</Empty.Root>
{/snippet}

{#snippet loadingLabel(text: string)}
	<p class="flex items-center gap-2 border-b px-4 py-2 text-sm text-muted-foreground" role="status">
		<Spinner />{text}
	</p>
{/snippet}

{#if current.area === 'inbox'}
	<InboxShell>
		{#snippet actions()}<StatePicker bind:value={key} />{/snippet}
		<div class="min-h-0 flex-1 overflow-y-auto">
			{#if current.kind === 'loading'}
				{@render loadingLabel('Fetching your promotions…')}
				<SkeletonTable />
			{:else}
				<div role={current.kind === 'error' ? 'alert' : undefined}>{@render message()}</div>
			{/if}
		</div>
	</InboxShell>
{:else}
	<ReaderChrome loading={current.kind === 'loading'}>
		{#snippet controls()}<StatePicker bind:value={key} />{/snippet}
		{#if current.kind === 'loading'}
			{@render loadingLabel('Opening “The Autumn Table”…')}
			<ReaderSkeleton />
		{:else}
			<div class="h-full overflow-y-auto" role="alert">{@render message()}</div>
		{/if}
	</ReaderChrome>
{/if}
