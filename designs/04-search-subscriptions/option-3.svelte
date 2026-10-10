<!--
	04 Search, subscriptions and discover · Option 3: One publishers hub with profiles

	Mobbin references (researched through the Mobbin MCP):
	- Contra — https://mobbin.com/screens/6f8b6384-bc09-46b6-b106-797bc7d433a0
	  Taken: one wide search field with a toggle beside it to switch what is being searched.
	- Front — https://mobbin.com/screens/c6ee2604-e9d3-4109-ab3f-3c1cfbc95a17
	  Taken: a list on the left with the selected item's detail beside it; result count above.
	- Maze — https://mobbin.com/screens/a0e8e7e9-6f03-422f-aaa6-24786af0e4b9
	  Taken: preferences grouped under headings with a short explanation under each title.
-->
<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import FilterIcon from '@lucide/svelte/icons/list-filter';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { ScrollArea } from '$lib/components/ui/scroll-area/index.js';
	import * as ToggleGroup from '$lib/components/ui/toggle-group/index.js';
	import { cn } from '$lib/utils.js';
	import { allDeliveries, type Publisher } from '$designs/mock/data';
	import InboxShell from '$designs/02-inbox/parts/inbox-shell.svelte';
	import PublisherAvatar from './parts/publisher-avatar.svelte';
	import {
		PublishersState,
		followConsent,
		followerCount,
		unfollowNote
	} from './parts/publishers-state.svelte';
	import ResultRows from './parts/result-rows.svelte';

	const publishers = new PublishersState();

	// One search field for the whole app; the toggle picks what it searches.
	let scope = $state<'promotions' | 'publishers'>('publishers');
	let selectedSlug = $state('saltmarsh-bakery');

	const matching = $derived(publishers.searchPublishers(publishers.query));
	const sections = $derived([
		{ label: 'Following', items: matching.filter((p) => publishers.isFollowing(p)) },
		{ label: 'Suggested for you', items: matching.filter((p) => !publishers.isFollowing(p)) }
	]);
	const selected = $derived(matching.find((p) => p.slug === selectedSlug) ?? matching[0]);
	const recent = (publisher: Publisher) =>
		allDeliveries.filter((d) => d.promotion.publisher.slug === publisher.slug);
</script>

<InboxShell title={scope === 'promotions' ? 'Inbox' : 'Publishers'}>
	<div class="flex items-center gap-2 border-b px-4 py-3">
		<div class="relative flex-1">
			<SearchIcon class="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
			<Input
				class="pl-8"
				placeholder={scope === 'promotions' ? 'Search promotions' : 'Search publishers'}
				aria-label="Search"
				bind:value={publishers.query}
			/>
		</div>
		<ToggleGroup.Root
			type="single"
			variant="outline"
			value={scope}
			onValueChange={(value) => value && (scope = value as typeof scope)}
			aria-label="Search in"
		>
			<ToggleGroup.Item value="promotions">Promotions</ToggleGroup.Item>
			<ToggleGroup.Item value="publishers">Publishers</ToggleGroup.Item>
		</ToggleGroup.Root>
	</div>

	{#if scope === 'promotions'}
		<p class="border-b px-4 py-2 text-sm text-muted-foreground" aria-live="polite">
			{publishers.results.length} promotions
			{#if publishers.publisherFilter}
				from {selected?.name}
				<Button
					variant="link"
					size="sm"
					class="h-auto p-0"
					onclick={() => (publishers.publisherFilter = null)}
				>
					Show all publishers
				</Button>
			{/if}
		</p>
		<ScrollArea class="min-h-0 flex-1"><ResultRows deliveries={publishers.results} /></ScrollArea>
	{:else}
		<div class="flex min-h-0 flex-1">
			<ScrollArea class="w-full shrink-0 border-r md:w-80">
				{#each sections as section (section.label)}
					{#if section.items.length}
						<h2 class="px-4 pt-4 pb-1 text-xs font-medium text-muted-foreground">
							{section.label} · {section.items.length}
						</h2>
						<ul class="px-2">
							{#each section.items as publisher (publisher.slug)}
								<li>
									<button
										type="button"
										class={cn(
											'flex w-full items-center gap-3 rounded-lg p-2 text-left text-sm hover:bg-accent/60',
											publisher.slug === selected?.slug && 'bg-accent'
										)}
										aria-current={publisher.slug === selected?.slug ? 'true' : undefined}
										onclick={() => (selectedSlug = publisher.slug)}
									>
										<PublisherAvatar {publisher} />
										<span class="min-w-0 flex-1">
											<PublisherAvatar {publisher} class="hidden" showName />
											<span class="block truncate text-xs text-muted-foreground">
												{publisher.category} · {publisher.cadence}
											</span>
										</span>
									</button>
								</li>
							{/each}
						</ul>
					{/if}
				{/each}
				{#if !matching.length}
					<p class="p-8 text-center text-sm text-muted-foreground">No publishers match.</p>
				{/if}
			</ScrollArea>

			{#if selected}
				<ScrollArea class="hidden min-w-0 flex-1 md:block">
					<div class="{selected.art} h-40"></div>
					<div class="mx-auto max-w-2xl px-6 pb-10">
						<PublisherAvatar
							publisher={selected}
							class="-mt-8 size-16 border-4 border-background"
						/>
						<div class="mt-3 flex flex-wrap items-start justify-between gap-3">
							<div>
								<h2 class="text-xl font-semibold">
									<PublisherAvatar publisher={selected} class="hidden" showName />
								</h2>
								<p class="text-sm text-muted-foreground">
									{selected.category} · {followerCount(selected)} · {selected.cadence}
								</p>
							</div>
							{#if publishers.isFollowing(selected)}
								<div class="flex gap-2">
									<Button
										variant="outline"
										size="sm"
										onclick={() => {
											publishers.publisherFilter = selected.slug;
											scope = 'promotions';
										}}
									>
										<FilterIcon /> Show only in inbox
									</Button>
									<Button variant="outline" size="sm" onclick={() => publishers.unfollow(selected)}>
										Unfollow
									</Button>
								</div>
							{:else}
								<Button size="sm" onclick={() => publishers.follow(selected)}>Follow</Button>
							{/if}
						</div>
						<p class="mt-4">{selected.description}</p>

						<section class="mt-6 rounded-lg border p-4 text-sm">
							<h3 class="flex items-center gap-2 font-medium">
								{publishers.isFollowing(selected)
									? 'You follow this publisher'
									: 'What following means'}
								{#if publishers.isFollowing(selected)}<Badge variant="secondary">Following</Badge
									>{/if}
							</h3>
							<p class="mt-1 text-muted-foreground">
								{publishers.isFollowing(selected) ? unfollowNote : followConsent(selected.name)}
							</p>
							{#if !publishers.isFollowing(selected)}
								<p class="mt-2 text-muted-foreground">{unfollowNote}</p>
							{/if}
						</section>

						<h3 class="mt-8 text-sm font-medium">
							{recent(selected).length ? 'Promotions you received' : 'No promotions received yet'}
						</h3>
						{#if recent(selected).length}
							<div class="mt-2 overflow-hidden rounded-lg border">
								<ResultRows deliveries={recent(selected)} />
							</div>
						{/if}
					</div>
				</ScrollArea>
			{/if}
		</div>
	{/if}
</InboxShell>
