<!--
	03 Reader · Option 2: Edge to edge with floating controls

	Mobbin references (researched through the Mobbin MCP):
	- Obvious (web) — https://mobbin.com/screens/96f27d01-4ea9-47f4-bc24-559c3ae4e4da
	  Taken: content fills the screen; a small floating pill at the bottom holds previous, position,
	  next and Exit.
	- Notion Mail (iOS) — https://mobbin.com/screens/59484aa7-87e2-4e90-bf30-306960344463
	  Taken: circular floating back button over the message, action pills floating at the bottom.
	- Apple Mail (iOS) — https://mobbin.com/screens/523cc9d8-8627-4ca4-9fc0-8010e11dbfd1
	  Taken: floating previous / next pair.
-->
<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import { cn } from '$lib/utils.js';
	import { ReaderNav, inboxHref } from './parts/reader-nav.svelte';

	const nav = new ReaderNav();
	const pill = 'rounded-full border bg-background/90 shadow-lg backdrop-blur';
</script>

<div class="relative h-svh bg-background">
	<h1 class="sr-only">{nav.delivery.title}, from {nav.delivery.publisher}</h1>

	<!-- The promotion owns the whole screen; every control floats above it. -->
	{#key nav.delivery.promotion.slug}
		<PromotionFrame promotion={nav.delivery.promotion} title={nav.frameTitle} />
	{/key}

	<Button
		variant="outline"
		href={inboxHref}
		class={cn(pill, 'absolute top-3 left-3 h-10 px-0 max-sm:w-10 sm:px-4')}
	>
		<ArrowLeftIcon /><span class="sr-only sm:not-sr-only">Back to Inbox</span>
	</Button>

	<div class={cn(pill, 'absolute top-3 right-3 hidden items-center p-1 sm:flex')}>
		{#each nav.actions as action (action.label)}
			<Button
				variant="ghost"
				size="sm"
				class="rounded-full"
				aria-pressed={action.active}
				onclick={action.run}
			>
				<action.icon class={cn(action.active && 'fill-amber-500 text-amber-500')} />
				{action.label}
			</Button>
		{/each}
	</div>

	<div
		class="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 sm:justify-center"
	>
		<!-- Phones: actions sit in a pill at the bottom left, paging at the bottom right. -->
		<div class={cn(pill, 'flex items-center p-1 sm:hidden')}>
			{#each nav.actions as action (action.label)}
				<Button
					variant="ghost"
					size="icon"
					class="rounded-full"
					aria-label={action.label}
					aria-pressed={action.active}
					onclick={action.run}
				>
					<action.icon class={cn(action.active && 'fill-amber-500 text-amber-500')} />
				</Button>
			{/each}
		</div>
		<div class={cn(pill, 'flex items-center p-1')}>
			<Button
				variant="ghost"
				size="icon"
				class="rounded-full"
				aria-label="Previous promotion"
				disabled={!nav.hasPrevious}
				onclick={() => nav.step(-1)}
			>
				<ChevronLeftIcon />
			</Button>
			<span class="px-2 text-xs text-muted-foreground tabular-nums">
				{nav.index + 1} / {nav.total}
			</span>
			<Button
				variant="ghost"
				size="icon"
				class="rounded-full"
				aria-label="Next promotion"
				disabled={!nav.hasNext}
				onclick={() => nav.step(1)}
			>
				<ChevronRightIcon />
			</Button>
		</div>
	</div>
</div>
