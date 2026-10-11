<script lang="ts">
	import BadgeCheckIcon from '@lucide/svelte/icons/badge-check';
	import * as Avatar from '$lib/components/ui/avatar/index.js';
	import { cn } from '$lib/utils.js';
	import type { Publisher } from '$designs/mock/data';

	let {
		publisher,
		class: className,
		showName = false
	}: { publisher: Publisher; class?: string; showName?: boolean } = $props();
</script>

<span class="flex min-w-0 items-center gap-2">
	<Avatar.Root class={cn('size-8', className)}>
		<Avatar.Fallback class="{publisher.art} text-[0.7em] font-semibold text-stone-900">
			{publisher.initials}
		</Avatar.Fallback>
	</Avatar.Root>
	{#if showName}
		<span class="truncate font-medium">{publisher.name}</span>
		{#if publisher.verified}
			<BadgeCheckIcon
				class="size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
				aria-label="Verified"
			/>
		{/if}
	{/if}
</span>
