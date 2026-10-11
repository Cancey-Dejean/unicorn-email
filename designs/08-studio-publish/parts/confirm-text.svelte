<!-- States plainly what cannot be undone, in the same words wherever the confirmation appears. -->
<script lang="ts">
	import type { PublishFlow } from './publish-flow.svelte';

	let { flow }: { flow: PublishFlow } = $props();
</script>

<p class="text-sm">
	{#if flow.when === 'now'}
		This starts delivering straight away to
		<span class="font-medium tabular-nums">{flow.audienceLabel} followers</span>.
	{:else}
		This goes out {flow.whenLabel} to everyone following then, about
		<span class="font-medium tabular-nums">{flow.audienceLabel} followers</span>.
	{/if}
</p>
<p class="mt-2 text-sm text-muted-foreground">
	{#if flow.when === 'now'}
		A copy that has been delivered cannot be changed or taken back. You can pause the rest while it
		is still going out.
	{:else}
		You can change or cancel it until it starts. After that, delivered copies cannot be changed or
		taken back.
	{/if}
</p>
