<!--
	05 Empty, loading and error states · CHOSEN: option 1, with option 2's empty inbox

	Mobbin references (researched through the Mobbin MCP):
	- Instagram — https://mobbin.com/screens/a0e4ba1d-595a-4943-81d4-0e857fb4fa6e
	  Taken: a centred icon, a short title, one line of help and a single button.
	- Skiff — https://mobbin.com/screens/f7e56d77-8f37-4741-8f7b-9fa1b2c0ddf4
	  Taken: errors use the same centred layout, with a primary action and a quieter second one.
	- GoFundMe — https://mobbin.com/screens/90bfbd85-1a4a-44a4-99f3-c3b32ea814d0
	  Taken: for the empty inbox only, a "Suggested for you" list with Follow buttons under the
	  message, so a new subscriber can fix it on the same screen.

	Follow goes through the same confirmation dialog as Discover (04), so consent is always stated.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import InboxShell from '$designs/02-inbox/parts/inbox-shell.svelte';
	import ConfirmDialog from '$designs/04-search-subscriptions/parts/confirm-dialog.svelte';
	import PublisherAvatar from '$designs/04-search-subscriptions/parts/publisher-avatar.svelte';
	import {
		PublishersState,
		followerCount
	} from '$designs/04-search-subscriptions/parts/publishers-state.svelte';
	import ReaderChrome from './parts/reader-chrome.svelte';
	import ReaderSkeleton from './parts/reader-skeleton.svelte';
	import SkeletonTable from './parts/skeleton-table.svelte';
	import StatePicker from './parts/state-picker.svelte';
	import { states } from './parts/states';

	// ?state=<key> opens a specific state, so each one can be linked to.
	let key = $state(page.url.searchParams.get('state') ?? 'inbox-empty');
	const current = $derived(states.find((s) => s.key === key) ?? states[0]);

	const publishers = new PublishersState();
	const suggestions = $derived(publishers.suggested.slice(0, 4));
</script>

{#snippet message()}
	<Empty.Root
		class={current.key === 'inbox-empty' ? 'mx-auto max-w-xl' : 'h-full'}
		role={current.kind === 'error' ? 'alert' : undefined}
	>
		<Empty.Header>
			<Empty.Media variant="icon"><current.icon /></Empty.Media>
			<Empty.Title>{current.title}</Empty.Title>
			<Empty.Description>{current.description}</Empty.Description>
		</Empty.Header>
		{#if current.key === 'inbox-empty'}
			<Empty.Content class="max-w-none">
				{#if suggestions.length}
					<div class="w-full text-left">
						<h3 class="text-sm font-medium">Suggested for you</h3>
						<ul class="mt-2 divide-y rounded-lg border">
							{#each suggestions as publisher (publisher.slug)}
								<li class="flex items-center gap-3 p-3 text-sm">
									<PublisherAvatar {publisher} class="size-9" />
									<div class="min-w-0 flex-1">
										<PublisherAvatar {publisher} class="hidden" showName />
										<p class="truncate text-muted-foreground">
											{publisher.category} · {followerCount(publisher)}
										</p>
									</div>
									<Button
										variant="outline"
										size="sm"
										aria-label="Follow {publisher.name}"
										onclick={() => (publishers.confirming = { publisher, action: 'follow' })}
									>
										Follow
									</Button>
								</li>
							{/each}
						</ul>
					</div>
				{/if}
				<Button variant="link">See all publishers in Discover</Button>
			</Empty.Content>
		{:else}
			<Empty.Content>
				<Button>{current.action}</Button>
				{#if current.secondary}<Button variant="link">{current.secondary}</Button>{/if}
			</Empty.Content>
		{/if}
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

<ConfirmDialog state={publishers} />
