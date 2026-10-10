<!--
	01 Overall direction · Option 3: Showcase inbox

	Mobbin references (researched through the Mobbin MCP):
	- Givingli — https://mobbin.com/screens/17d1e6c9-66db-464a-bb1f-19b076c63b76
	  Taken: minimal icon-and-label navigation, short list, large edge-to-edge pane where the
	  opened item is the hero, floating pill controls over the content.
	- Matter — https://mobbin.com/screens/2214f7f4-9b62-422f-af70-66977abd72ea
	  Taken: image-forward cards with the title overlaid, dark canvas that lets artwork carry colour.
-->
<script lang="ts">
	import type { Component } from 'svelte';
	import InboxIcon from '@lucide/svelte/icons/inbox';
	import StarIcon from '@lucide/svelte/icons/star';
	import ArchiveIcon from '@lucide/svelte/icons/archive';
	import CompassIcon from '@lucide/svelte/icons/compass';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import Maximize2Icon from '@lucide/svelte/icons/maximize-2';
	import CheckIcon from '@lucide/svelte/icons/check';
	import * as Avatar from '$lib/components/ui/avatar/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { ScrollArea } from '$lib/components/ui/scroll-area/index.js';
	import { cn } from '$lib/utils.js';
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import { deliveries, frameTitle, unreadCount } from '$designs/mock/data';

	const nav: { name: string; icon: Component; active?: boolean }[] = [
		{ name: 'Inbox', icon: InboxIcon, active: true },
		{ name: 'Saved', icon: StarIcon },
		{ name: 'Archive', icon: ArchiveIcon },
		{ name: 'Discover', icon: CompassIcon }
	];
	const selected = deliveries[0];
</script>

<!-- The `dark` class switches every shadcn-svelte token to the dark theme for this design. -->
<div class="dark flex h-svh overflow-hidden bg-background text-sm text-foreground">
	<aside class="hidden w-18 shrink-0 flex-col items-center gap-2 py-4 md:flex">
		<span
			class="grid size-9 place-items-center rounded-xl bg-primary text-base font-black text-primary-foreground"
		>
			E
		</span>
		<nav aria-label="Main" class="mt-4 flex flex-col gap-1">
			{#each nav as item (item.name)}
				<Button
					variant={item.active ? 'secondary' : 'ghost'}
					class="h-auto w-14 flex-col gap-1 rounded-xl py-2 text-[10px]"
					aria-current={item.active ? 'page' : undefined}
				>
					<item.icon class="size-5" />{item.name}
				</Button>
			{/each}
		</nav>
		<Avatar.Root class="mt-auto size-8"
			><Avatar.Fallback class="text-xs">JD</Avatar.Fallback></Avatar.Root
		>
	</aside>

	<section aria-label="Inbox" class="flex w-full shrink-0 flex-col md:w-80">
		<header class="flex items-center justify-between px-4 pt-5 pb-3">
			<h1 class="text-2xl font-bold tracking-tight">Inbox</h1>
			<Badge variant="secondary">{unreadCount} new</Badge>
		</header>
		<ScrollArea class="min-h-0 flex-1">
			<ul class="space-y-2 px-3 pb-4">
				{#each deliveries as delivery (delivery.id)}
					<li>
						<button
							type="button"
							aria-current={delivery.id === selected.id ? 'true' : undefined}
							class={cn(
								'relative block w-full overflow-hidden rounded-2xl text-left',
								delivery.id === selected.id && 'ring-2 ring-ring'
							)}
						>
							<div class="{delivery.art} h-28"></div>
							<div
								class="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-black/90 via-black/30 to-transparent p-3 text-white"
							>
								<p class="flex items-center gap-2 text-[11px] text-white/80">
									{#if delivery.unread}<Badge class="h-4 px-1.5 text-[10px]">New</Badge>{/if}
									<span class="truncate">{delivery.publisher}</span>
									<span class="ml-auto">{delivery.date}</span>
								</p>
								<p class="mt-0.5 truncate text-[15px] font-semibold">{delivery.title}</p>
							</div>
						</button>
					</li>
				{/each}
			</ul>
		</ScrollArea>
	</section>

	<main class="relative m-2 hidden flex-1 overflow-hidden rounded-3xl bg-white md:block">
		<div class="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4">
			<Button variant="secondary" size="sm" class="rounded-full"><ArrowLeftIcon /> Inbox</Button>
			<div class="flex gap-2">
				<Button variant="secondary" size="sm" class="rounded-full"><StarIcon /> Save</Button>
				<Button variant="secondary" size="sm" class="rounded-full"><ArchiveIcon /> Archive</Button>
				<Button size="sm" class="rounded-full"><Maximize2Icon /> Full screen</Button>
			</div>
		</div>
		<PromotionFrame promotion={selected.promotion} title={frameTitle(selected.promotion)} />
		<div
			class="absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-2xl bg-background/90 px-4 py-3 backdrop-blur"
		>
			<Avatar.Root class="size-9">
				<Avatar.Fallback class="{selected.art} text-xs font-bold text-stone-900">
					{selected.initials}
				</Avatar.Fallback>
			</Avatar.Root>
			<div class="min-w-0">
				<p class="truncate font-semibold">{selected.title}</p>
				<p class="text-xs text-muted-foreground">
					{selected.publisher} · Verified · Today, {selected.date}
				</p>
			</div>
			<Button variant="outline" size="sm" class="ml-auto rounded-full"
				>Following <CheckIcon /></Button
			>
		</div>
	</main>
</div>
