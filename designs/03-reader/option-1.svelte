<!--
	03 Reader · Option 1: Top bar reader

	Mobbin references (researched through the Mobbin MCP):
	- Substack (web) — https://mobbin.com/screens/748e369a-1f0e-444f-a010-dd66dafd23bb
	  Taken: a slim bar above the content with the way out on the left, the publication in the
	  middle, actions on the right and previous / next arrows.
	- Microsoft Outlook (iOS) — https://mobbin.com/screens/3502aa8b-f0ab-4d42-806a-b4aa94adfee7
	  Taken: on phones, back stays at the top and message actions move to a bar at the bottom.
-->
<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ChevronUpIcon from '@lucide/svelte/icons/chevron-up';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import BadgeCheckIcon from '@lucide/svelte/icons/badge-check';
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import * as Avatar from '$lib/components/ui/avatar/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import { cn } from '$lib/utils.js';
	import { ReaderNav } from './parts/reader-nav.svelte';

	const nav = new ReaderNav();
</script>

<div class="flex h-svh flex-col bg-background">
	<header class="flex h-14 shrink-0 items-center gap-2 border-b px-2 sm:px-4">
		<Button variant="ghost" size="sm" href={nav.inboxHref}>
			<ArrowLeftIcon /><span class="sr-only sm:not-sr-only">Back to Inbox</span>
		</Button>
		<Separator orientation="vertical" class="mx-1 hidden sm:block data-vertical:h-5" />
		<Avatar.Root class="size-7">
			<Avatar.Fallback class="{nav.delivery.art} text-[10px] font-semibold text-stone-900">
				{nav.delivery.initials}
			</Avatar.Fallback>
		</Avatar.Root>
		<div class="min-w-0">
			<h1 class="truncate text-sm font-medium">{nav.delivery.title}</h1>
			<p class="flex items-center gap-1 text-xs text-muted-foreground">
				<span class="truncate">{nav.delivery.publisher}</span>
				{#if nav.delivery.promotion.publisher.verified}
					<BadgeCheckIcon
						class="size-3 shrink-0 text-emerald-700 dark:text-emerald-400"
						aria-label="Verified"
					/>
				{/if}
				<span class="shrink-0">· {nav.delivery.date}</span>
			</p>
		</div>

		<div class="ml-auto hidden items-center gap-1 sm:flex">
			{#each nav.actions as action (action.label)}
				<Button variant="ghost" size="sm" aria-pressed={action.active} onclick={action.run}>
					<action.icon class={cn(action.active && 'fill-amber-500 text-amber-500')} />
					<span class="hidden lg:inline">{action.label}</span>
					<span class="sr-only lg:hidden">{action.label}</span>
				</Button>
			{/each}
			<Separator orientation="vertical" class="mx-1 data-vertical:h-5" />
			<span class="text-xs text-muted-foreground tabular-nums">{nav.index + 1} of {nav.total}</span>
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label="Previous promotion"
				disabled={!nav.hasPrevious}
				onclick={() => nav.step(-1)}
			>
				<ChevronUpIcon />
			</Button>
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label="Next promotion"
				disabled={!nav.hasNext}
				onclick={() => nav.step(1)}
			>
				<ChevronDownIcon />
			</Button>
		</div>
	</header>

	<main class="min-h-0 flex-1">
		{#key nav.delivery.promotion.slug}
			<PromotionFrame promotion={nav.delivery.promotion} title={nav.frameTitle} />
		{/key}
	</main>

	<!-- Phones: actions move to the bottom, within thumb reach. -->
	<footer class="flex shrink-0 items-center justify-around border-t p-1 sm:hidden">
		{#each nav.actions as action (action.label)}
			<Button
				variant="ghost"
				class="h-auto flex-col gap-0.5 px-3 py-1.5 text-[11px]"
				aria-pressed={action.active}
				onclick={action.run}
			>
				<action.icon class={cn('size-5', action.active && 'fill-amber-500 text-amber-500')} />
				{action.label}
			</Button>
		{/each}
		<Button
			variant="ghost"
			class="h-auto flex-col gap-0.5 px-3 py-1.5 text-[11px]"
			disabled={!nav.hasNext}
			onclick={() => nav.step(1)}
		>
			<ChevronDownIcon class="size-5" />Next
		</Button>
	</footer>
</div>
