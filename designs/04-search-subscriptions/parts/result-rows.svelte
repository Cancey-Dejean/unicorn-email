<script lang="ts">
	import StarIcon from '@lucide/svelte/icons/star';
	import { cn } from '$lib/utils.js';
	import type { Delivery } from '$designs/mock/data';
	import PublisherAvatar from './publisher-avatar.svelte';

	let { deliveries }: { deliveries: Delivery[] } = $props();
</script>

<ul class="divide-y">
	{#each deliveries as delivery (delivery.id)}
		<li>
			<button
				type="button"
				class="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-accent/60"
			>
				<PublisherAvatar publisher={delivery.promotion.publisher} class="size-7" />
				<span
					class={cn('w-40 shrink-0 truncate max-md:hidden', delivery.unread && 'font-semibold')}
				>
					{delivery.publisher}
				</span>
				<span class="min-w-0 flex-1 truncate">
					{#if delivery.unread}<span class="sr-only">Unread.</span>{/if}
					<span class={cn(delivery.unread && 'font-semibold')}>{delivery.title}</span>
					<span class="text-muted-foreground">— {delivery.preheader}</span>
				</span>
				{#if delivery.archived}
					<span class="shrink-0 text-xs text-muted-foreground">Archived</span>
				{/if}
				{#if delivery.favorite}
					<StarIcon class="size-3.5 shrink-0 fill-amber-500 text-amber-500" aria-label="Favorite" />
				{/if}
				<span class="w-20 shrink-0 text-right text-xs text-muted-foreground">{delivery.date}</span>
			</button>
		</li>
	{:else}
		<li class="p-10 text-center text-sm text-muted-foreground">
			No promotions match. Try a different word or clear the filters.
		</li>
	{/each}
</ul>
