<!-- The chosen reader's top bar (03), reduced to what is known before a promotion has loaded. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';

	let {
		loading = false,
		controls,
		children
	}: { loading?: boolean; controls?: Snippet; children: Snippet } = $props();
</script>

<div class="flex h-svh flex-col bg-background">
	<header class="flex h-14 shrink-0 items-center gap-2 border-b px-2 sm:px-4">
		<Button variant="ghost" size="sm">
			<ArrowLeftIcon /><span class="sr-only sm:not-sr-only">Back to Inbox</span>
		</Button>
		<Separator orientation="vertical" class="mx-1 hidden sm:block data-vertical:h-5" />
		{#if loading}
			<Skeleton class="size-7 rounded-full" />
			<div class="space-y-1.5">
				<Skeleton class="h-3.5 w-20 sm:w-56" /><Skeleton class="h-3 w-14 sm:w-32" />
			</div>
		{:else}
			<p class="text-sm text-muted-foreground">Promotion</p>
		{/if}
		<div class="ml-auto min-w-0">{@render controls?.()}</div>
	</header>
	<main class="min-h-0 flex-1" aria-busy={loading}>{@render children()}</main>
</div>
