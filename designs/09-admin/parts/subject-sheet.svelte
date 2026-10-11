<!--
	A publisher or a promotion in a side sheet, with its one action. A promotion is shown through
	PromotionFrame, exactly as subscribers see it, so a takedown is decided on the real thing.
-->
<script lang="ts">
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import * as Sheet from '$lib/components/ui/sheet/index.js';
	import { formatCount } from '$designs/mock/studio';
	import AdminBadge from './admin-badge.svelte';
	import type { AdminState } from './admin-state.svelte';
	import PublisherDetail from './publisher-detail.svelte';
	import SubjectAction from './subject-action.svelte';

	let { state: admin }: { state: AdminState } = $props();
	const subject = $derived(admin.viewing);
</script>

<Sheet.Root bind:open={() => subject !== null, (open) => !open && (admin.viewing = null)}>
	<Sheet.Content class="w-full gap-0 sm:max-w-xl">
		{#if subject?.kind === 'publisher'}
			<Sheet.Header class="sr-only">
				<Sheet.Title>{subject.publisher.publisher.name}</Sheet.Title>
				<Sheet.Description>Publisher details</Sheet.Description>
			</Sheet.Header>
			<div class="overflow-y-auto p-6 pt-12">
				<PublisherDetail state={admin} publisher={subject.publisher} />
			</div>
		{:else if subject}
			{@const item = subject.promotion}
			<Sheet.Header class="pr-12">
				<Sheet.Title class="truncate">{item.promotion.title}</Sheet.Title>
				<Sheet.Description>
					{item.promotion.publisher.name} · {item.published} · {formatCount(item.delivered)} delivered
				</Sheet.Description>
				<div class="flex flex-wrap items-center gap-2 pt-2 text-sm">
					<AdminBadge status={item.status} />
					<span class="text-muted-foreground">
						{item.reason ?? (item.reports ? `${item.reports} reports` : 'No reports')}
					</span>
					<span class="ms-auto"><SubjectAction state={admin} {subject} /></span>
				</div>
			</Sheet.Header>
			<div class="min-h-0 flex-1 border-t">
				<PromotionFrame
					promotion={item.promotion}
					title="Promotion from {item.promotion.publisher.name}: {item.promotion.title}"
				/>
			</div>
		{/if}
	</Sheet.Content>
</Sheet.Root>
