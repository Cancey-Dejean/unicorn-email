<script lang="ts">
	import ChevronsRightIcon from '@lucide/svelte/icons/chevrons-right';
	import StarIcon from '@lucide/svelte/icons/star';
	import ArchiveIcon from '@lucide/svelte/icons/archive';
	import ArchiveRestoreIcon from '@lucide/svelte/icons/archive-restore';
	import MailIcon from '@lucide/svelte/icons/mail';
	import Maximize2Icon from '@lucide/svelte/icons/maximize-2';
	import BadgeCheckIcon from '@lucide/svelte/icons/badge-check';
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import * as Avatar from '$lib/components/ui/avatar/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { cn } from '$lib/utils.js';
	import { frameTitle } from '$designs/mock/data';
	import { readerHref } from '$designs/03-reader/parts/links';
	import type { InboxState } from './inbox-state.svelte';

	let {
		inbox,
		closable = true,
		class: className
	}: { inbox: InboxState; closable?: boolean; class?: string } = $props();

	const delivery = $derived(inbox.opened);
</script>

<section aria-label="Reading pane" class={cn('flex h-full flex-col', className)}>
	{#if delivery}
		<div class="flex items-center gap-1 border-b px-3 py-2">
			{#if closable}
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label="Close reading pane"
					onclick={() => inbox.close()}
				>
					<ChevronsRightIcon />
				</Button>
			{/if}
			<Button variant="ghost" size="sm" onclick={() => inbox.toggle(delivery.id, 'favorite')}>
				<StarIcon class={cn(delivery.favorite && 'fill-amber-500 text-amber-500')} />
				{delivery.favorite ? 'Favorited' : 'Favorite'}
			</Button>
			<Button variant="ghost" size="sm" onclick={() => inbox.toggle(delivery.id, 'archived')}>
				{#if delivery.archived}<ArchiveRestoreIcon /> Unarchive{:else}<ArchiveIcon /> Archive{/if}
			</Button>
			<Button variant="ghost" size="sm" onclick={() => inbox.toggle(delivery.id, 'unread')}>
				<MailIcon /> Mark unread
			</Button>
			<Button size="sm" class="ml-auto" href={readerHref(delivery.id, inbox.folder)}>
				<Maximize2Icon /> Expand
			</Button>
		</div>

		<header class="border-b px-5 py-4">
			<h2 class="text-lg font-semibold">{delivery.title}</h2>
			<div class="mt-2 flex items-center gap-2 text-sm">
				<Avatar.Root class="size-6">
					<Avatar.Fallback class="{delivery.art} text-[10px] font-semibold text-stone-900">
						{delivery.initials}
					</Avatar.Fallback>
				</Avatar.Root>
				<span class="font-medium">{delivery.publisher}</span>
				{#if delivery.promotion.publisher.verified}
					<Badge variant="outline" class="gap-1 text-emerald-700 dark:text-emerald-400">
						<BadgeCheckIcon class="size-3" /> Verified
					</Badge>
				{/if}
				<span class="ml-auto text-xs text-muted-foreground">{delivery.date}</span>
			</div>
		</header>

		<div class="min-h-0 flex-1 bg-muted p-4">
			<div class="h-full overflow-hidden rounded-lg border shadow-xs">
				{#key delivery.promotion.slug}
					<PromotionFrame promotion={delivery.promotion} title={frameTitle(delivery.promotion)} />
				{/key}
			</div>
		</div>
	{:else}
		<div class="grid h-full place-items-center p-8 text-center text-sm text-muted-foreground">
			Select a promotion to read it here.
		</div>
	{/if}
</section>
