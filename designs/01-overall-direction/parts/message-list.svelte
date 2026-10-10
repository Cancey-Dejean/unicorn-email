<script lang="ts">
	import type { Snippet } from 'svelte';
	import SearchIcon from '@lucide/svelte/icons/search';
	import StarIcon from '@lucide/svelte/icons/star';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { ScrollArea } from '$lib/components/ui/scroll-area/index.js';
	import { cn } from '$lib/utils.js';
	import { deliveryGroups } from '$designs/mock/data';

	let {
		selectedId = 1,
		showSearch = false,
		leading
	}: { selectedId?: number; showSearch?: boolean; leading?: Snippet } = $props();
</script>

<div class="flex h-full flex-col">
	<header class="flex items-center gap-2 border-b px-4 py-2.5">
		{@render leading?.()}
		<h1 class="text-base font-semibold">Inbox</h1>
		<div class="ml-auto flex items-center gap-1.5">
			{#if showSearch}
				<div class="relative hidden sm:block">
					<SearchIcon
						class="absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground"
					/>
					<Input class="h-8 w-40 pl-7" placeholder="Search" aria-label="Search inbox" />
				</div>
			{/if}
			<Button variant="outline" size="sm">All publishers <ChevronDownIcon /></Button>
			<Button variant="outline" size="sm">Unread only</Button>
		</div>
	</header>

	<ScrollArea class="min-h-0 flex-1">
		{#each deliveryGroups as group (group.label)}
			<h2 class="px-4 pt-5 pb-1.5 text-xs font-medium text-muted-foreground">{group.label}</h2>
			<ul>
				{#each group.items as delivery (delivery.id)}
					<li>
						<button
							type="button"
							aria-current={delivery.id === selectedId ? 'true' : undefined}
							class={cn(
								'flex w-full items-center gap-3 px-4 py-2 text-left text-sm hover:bg-accent/60',
								delivery.id === selectedId && 'bg-accent'
							)}
						>
							<span class={cn('size-1.5 shrink-0 rounded-full', delivery.unread && 'bg-blue-600')}
							></span>
							{#if delivery.unread}<span class="sr-only">Unread.</span>{/if}
							<span
								class={cn(
									'w-36 shrink-0 truncate',
									delivery.unread ? 'font-semibold' : 'text-muted-foreground'
								)}
							>
								{delivery.publisher}
							</span>
							<span class="min-w-0 flex-1 truncate">
								<span class={cn(delivery.unread && 'font-semibold')}>{delivery.title}</span>
								<span class="text-muted-foreground">{delivery.preheader}</span>
							</span>
							{#if delivery.favorite}
								<StarIcon class="size-3.5 shrink-0 fill-amber-500 text-amber-500" />
								<span class="sr-only">Favorite.</span>
							{/if}
							<span class="w-16 shrink-0 text-right text-xs text-muted-foreground">
								{delivery.date}
							</span>
						</button>
					</li>
				{/each}
			</ul>
		{/each}
	</ScrollArea>
</div>
