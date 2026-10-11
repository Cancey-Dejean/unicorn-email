<!-- What happened after publishing, for each status, with the one action that matters. -->
<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import { formatCount } from '$designs/mock/studio';
	import { primaryAction } from '$designs/06-studio-lists/parts/promotion-actions.svelte';
	import StatusBadge from '$designs/06-studio-lists/parts/status-badge.svelte';
	import type { PublishFlow } from './publish-flow.svelte';

	let { flow, compact = false }: { flow: PublishFlow; compact?: boolean } = $props();

	const copy = $derived(
		{
			scheduled: {
				title: `Scheduled for ${flow.whenLabel}`,
				text: 'Nothing has gone out yet. You can change or cancel it until it starts.',
				secondary: 'Cancel schedule'
			},
			publishing: {
				title: `Publishing to ${flow.audienceLabel} followers`,
				text: 'You can leave this page. Publishing carries on without you.',
				secondary: ''
			},
			published: {
				title: `Published to ${flow.audienceLabel} followers`,
				text: 'Finished today at 10:31 AM. It is now in their inboxes.',
				secondary: 'Back to promotions'
			},
			paused: {
				title: 'Paused',
				text: 'Followers who already have it keep it. Resume to deliver to the rest, or leave it here.',
				secondary: 'Stop for good'
			},
			failed: {
				title: 'Publishing failed',
				text: 'Nothing was delivered. An image went missing after the template changed. Fix it and try again.',
				secondary: 'Back to promotions'
			}
		}[flow.status ?? 'scheduled']
	);
	const percent = $derived(
		flow.delivered === null ? null : Math.round((flow.delivered / flow.audience) * 100)
	);
</script>

{#if flow.status}
	<div role={flow.status === 'failed' ? 'alert' : 'status'}>
		<StatusBadge status={flow.status} />
		<h2 class={compact ? 'mt-2 font-semibold' : 'mt-3 text-xl font-semibold'}>{copy.title}</h2>
		{#if percent !== null && flow.status !== 'failed'}
			<div
				class="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
				role="progressbar"
				aria-label="Delivered"
				aria-valuenow={percent}
				aria-valuemin={0}
				aria-valuemax={100}
			>
				<div class="h-full bg-primary" style="width: {percent}%"></div>
			</div>
			<p class="mt-1.5 text-sm tabular-nums">
				{formatCount(flow.delivered)} of {flow.audienceLabel} delivered
			</p>
		{/if}
		<p class="mt-2 text-sm text-muted-foreground">{copy.text}</p>
		<div class="mt-4 flex flex-wrap gap-2">
			<Button variant={flow.status === 'published' ? 'outline' : 'default'}>
				{primaryAction[flow.status]}
			</Button>
			{#if copy.secondary}<Button variant="ghost">{copy.secondary}</Button>{/if}
		</div>
	</div>
{/if}
