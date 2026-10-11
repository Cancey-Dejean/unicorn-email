<script lang="ts">
	import ChevronsRightIcon from '@lucide/svelte/icons/chevrons-right';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import StarIcon from '@lucide/svelte/icons/star';
	import ArchiveIcon from '@lucide/svelte/icons/archive';
	import Maximize2Icon from '@lucide/svelte/icons/maximize-2';
	import BadgeCheckIcon from '@lucide/svelte/icons/badge-check';
	import * as Avatar from '$lib/components/ui/avatar/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import { deliveries, frameTitle } from '$designs/mock/data';

	const delivery = deliveries[0];
</script>

<section aria-label="Reading pane" class="flex h-full flex-col">
	<div class="flex items-center justify-between border-b px-3 py-2">
		<div class="flex">
			<Button variant="ghost" size="icon-sm" aria-label="Close reading pane">
				<ChevronsRightIcon />
			</Button>
			<Button variant="ghost" size="icon-sm" aria-label="Previous message"><ArrowUpIcon /></Button>
			<Button variant="ghost" size="icon-sm" aria-label="Next message"><ArrowDownIcon /></Button>
		</div>
		<div class="flex items-center gap-1">
			<Button variant="ghost" size="sm"><StarIcon /> Favorite</Button>
			<Button variant="ghost" size="sm"><ArchiveIcon /> Archive</Button>
			<Button size="sm"><Maximize2Icon /> Expand</Button>
		</div>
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
			<Badge variant="outline" class="gap-1 text-emerald-700 dark:text-emerald-400">
				<BadgeCheckIcon class="size-3" /> Verified
			</Badge>
			<span class="ml-auto text-xs text-muted-foreground">Today, {delivery.date}</span>
		</div>
	</header>

	<div class="min-h-0 flex-1 bg-muted p-4">
		<div class="h-full overflow-hidden rounded-lg border shadow-xs">
			<PromotionFrame promotion={delivery.promotion} title={frameTitle(delivery.promotion)} />
		</div>
	</div>
</section>
