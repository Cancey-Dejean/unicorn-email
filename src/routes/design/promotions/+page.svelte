<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as ToggleGroup from '$lib/components/ui/toggle-group/index.js';
	import { cn } from '$lib/utils.js';
	import { frameTitle, promotionList } from '$designs/mock/data';

	// Container widths the same promotion has to work at.
	const widths = [
		{ value: 'mobile', label: 'Mobile', class: 'w-[375px]' },
		{ value: 'pane', label: 'Pane', class: 'w-[520px]' },
		{ value: 'tablet', label: 'Tablet', class: 'w-[768px]' },
		{ value: 'full', label: 'Full', class: 'w-full' }
	];

	let slug = $state(promotionList[0].slug);
	let width = $state('pane');

	const promotion = $derived(promotionList.find((p) => p.slug === slug) ?? promotionList[0]);
	const widthClass = $derived(widths.find((w) => w.value === width)?.class ?? 'w-full');
</script>

<svelte:head><title>Sample promotions · Email Mark designs</title></svelte:head>

<div class="flex h-svh flex-col">
	<header class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2">
		<Button variant="ghost" size="sm" href={resolve('/design')}><ArrowLeftIcon /> Designs</Button>
		<h1 class="font-medium">Sample promotions</h1>
		<ToggleGroup.Root
			type="single"
			variant="outline"
			size="sm"
			value={width}
			onValueChange={(value) => value && (width = value)}
			aria-label="Preview width"
			class="ml-auto"
		>
			{#each widths as option (option.value)}
				<ToggleGroup.Item value={option.value}>{option.label}</ToggleGroup.Item>
			{/each}
		</ToggleGroup.Root>
	</header>

	<div class="flex min-h-0 flex-1">
		<nav aria-label="Promotions" class="w-72 shrink-0 overflow-y-auto border-r p-2">
			{#each promotionList as item (item.slug)}
				<button
					type="button"
					aria-current={item.slug === slug ? 'true' : undefined}
					class={cn(
						'block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-accent/60',
						item.slug === slug && 'bg-accent'
					)}
					onclick={() => (slug = item.slug)}
				>
					<span class="flex items-center gap-2 text-xs text-muted-foreground">
						{item.publisher.name}
						<Badge variant="outline" class="ml-auto">
							{item.authoredWith === 'tailwind' ? 'Tailwind' : 'CSS'}
						</Badge>
					</span>
					<span class="mt-0.5 block font-medium">{item.title}</span>
				</button>
			{/each}
		</nav>

		<main class="flex min-w-0 flex-1 justify-center overflow-x-auto bg-muted p-4">
			<div
				class={cn(
					'h-full max-w-full shrink-0 overflow-hidden rounded-lg border shadow-xs',
					widthClass
				)}
			>
				{#key promotion.slug}
					<PromotionFrame {promotion} title={frameTitle(promotion)} />
				{/key}
			</div>
		</main>
	</div>
</div>
