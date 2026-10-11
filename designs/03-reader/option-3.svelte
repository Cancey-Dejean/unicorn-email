<!--
	03 Reader · Option 3: Stage with a side rail

	Mobbin references (researched through the Mobbin MCP):
	- Mistral AI (web) — https://mobbin.com/screens/bcb01f7b-a499-4958-8b20-db03ff2062c1
	  Taken: the document as a centred page on a quiet canvas, close and title at the top left,
	  a vertical rail of tools at the right edge.
	- Matter (web) — https://mobbin.com/screens/93dc0dbd-a31c-4720-ae35-43112a852628
	  Taken: icon-only actions stacked in the margin beside the reading column.
-->
<script lang="ts">
	import XIcon from '@lucide/svelte/icons/x';
	import ChevronUpIcon from '@lucide/svelte/icons/chevron-up';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import BadgeCheckIcon from '@lucide/svelte/icons/badge-check';
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import { cn } from '$lib/utils.js';
	import { ReaderNav } from './parts/reader-nav.svelte';

	const nav = new ReaderNav();
</script>

<div class="flex h-svh flex-col bg-muted">
	<header class="flex h-14 shrink-0 items-center gap-3 px-3 sm:px-4">
		<Button variant="ghost" size="icon" href={nav.inboxHref} aria-label="Back to Inbox">
			<XIcon />
		</Button>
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
		<span class="ml-auto hidden text-xs text-muted-foreground tabular-nums sm:inline">
			{nav.index + 1} of {nav.total}
		</span>
	</header>

	<div class="flex min-h-0 flex-1 gap-3 px-0 sm:px-4 sm:pb-4">
		<main
			class="mx-auto h-full w-full max-w-4xl overflow-hidden bg-background sm:rounded-xl sm:border sm:shadow-sm"
		>
			{#key nav.delivery.promotion.slug}
				<PromotionFrame promotion={nav.delivery.promotion} title={nav.frameTitle} />
			{/key}
		</main>

		<!-- Tablet and up: actions stack in a rail beside the page. -->
		<aside
			aria-label="Promotion actions"
			class="hidden h-fit flex-col items-center gap-1 self-center rounded-xl border bg-background p-1 shadow-sm sm:flex"
		>
			{#each nav.actions as action (action.label)}
				<Button
					variant="ghost"
					size="icon"
					aria-label={action.label}
					title={action.label}
					aria-pressed={action.active}
					onclick={action.run}
				>
					<action.icon class={cn(action.active && 'fill-amber-500 text-amber-500')} />
				</Button>
			{/each}
			<Separator class="my-1" />
			<Button
				variant="ghost"
				size="icon"
				aria-label="Previous promotion"
				title="Previous"
				disabled={!nav.hasPrevious}
				onclick={() => nav.step(-1)}
			>
				<ChevronUpIcon />
			</Button>
			<Button
				variant="ghost"
				size="icon"
				aria-label="Next promotion"
				title="Next"
				disabled={!nav.hasNext}
				onclick={() => nav.step(1)}
			>
				<ChevronDownIcon />
			</Button>
		</aside>
	</div>

	<!-- Phones: the rail becomes a bar along the bottom. -->
	<footer class="flex shrink-0 items-center justify-around border-t bg-background p-1 sm:hidden">
		{#each nav.actions as action (action.label)}
			<Button
				variant="ghost"
				size="icon"
				aria-label={action.label}
				aria-pressed={action.active}
				onclick={action.run}
			>
				<action.icon class={cn('size-5', action.active && 'fill-amber-500 text-amber-500')} />
			</Button>
		{/each}
		<Button
			variant="ghost"
			size="icon"
			aria-label="Previous promotion"
			disabled={!nav.hasPrevious}
			onclick={() => nav.step(-1)}
		>
			<ChevronUpIcon class="size-5" />
		</Button>
		<Button
			variant="ghost"
			size="icon"
			aria-label="Next promotion"
			disabled={!nav.hasNext}
			onclick={() => nav.step(1)}
		>
			<ChevronDownIcon class="size-5" />
		</Button>
	</footer>
</div>
