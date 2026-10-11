<script lang="ts" module>
	import type { PublicationStatus } from '$designs/mock/studio';

	/** The one thing a designer most likely wants to do with a promotion in each status. */
	export const primaryAction: Record<PublicationStatus, string> = {
		draft: 'Edit',
		scheduled: 'Reschedule',
		publishing: 'Pause',
		published: 'View results',
		paused: 'Resume',
		failed: 'Fix and retry'
	};
</script>

<script lang="ts">
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import type { StudioPromotion } from '$designs/mock/studio';

	let { promotion }: { promotion: StudioPromotion } = $props();
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="ghost" size="icon-sm" aria-label="Actions for {promotion.title}">
				<EllipsisIcon />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-44">
		<DropdownMenu.Item>{primaryAction[promotion.status]}</DropdownMenu.Item>
		<DropdownMenu.Item>Preview</DropdownMenu.Item>
		<DropdownMenu.Item>Duplicate</DropdownMenu.Item>
		{#if promotion.status === 'draft' || promotion.status === 'scheduled'}
			<DropdownMenu.Separator />
			<DropdownMenu.Item variant="destructive">
				{promotion.status === 'draft' ? 'Delete draft' : 'Cancel schedule'}
			</DropdownMenu.Item>
		{/if}
	</DropdownMenu.Content>
</DropdownMenu.Root>
