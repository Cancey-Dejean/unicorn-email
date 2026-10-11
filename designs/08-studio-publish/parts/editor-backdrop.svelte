<!-- The chosen editor (07), reduced to its bar and preview, as the place publishing starts from. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import type { PublishFlow } from './publish-flow.svelte';
	import StagePicker from './stage-picker.svelte';

	let { flow, publish, banner }: { flow: PublishFlow; publish: Snippet; banner?: Snippet } =
		$props();
</script>

<div class="flex h-svh flex-col bg-muted/60">
	<header class="flex h-14 shrink-0 items-center gap-2 px-3">
		<Button variant="ghost" size="icon-sm" aria-label="Back to promotions"
			><ChevronLeftIcon /></Button
		>
		<h1 class="min-w-0 truncate text-sm font-medium">{flow.title}</h1>
		<div class="ml-auto flex items-center gap-2">
			<span class="max-md:hidden"><StagePicker {flow} /></span>
			{@render publish()}
		</div>
	</header>
	{@render banner?.()}
	<main class="min-h-0 flex-1 p-2 pt-0">
		<div
			class="mx-auto h-full max-w-3xl overflow-hidden rounded-2xl border bg-background shadow-sm"
		>
			<PromotionFrame promotion={flow.promotion} title="Preview of {flow.title}" />
		</div>
	</main>
</div>
