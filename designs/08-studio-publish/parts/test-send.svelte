<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import { Button } from '$lib/components/ui/button/index.js';
	import type { PublishFlow } from './publish-flow.svelte';

	let { flow }: { flow: PublishFlow } = $props();
</script>

{#if flow.testSent}
	<p class="flex items-center gap-1.5 text-sm text-muted-foreground" role="status">
		<CheckIcon class="size-4 text-emerald-700 dark:text-emerald-400" /> Test sent to your own inbox.
	</p>
{:else}
	<Button variant="link" class="h-auto justify-start p-0" onclick={() => flow.sendTest()}>
		Send a test to my inbox first
	</Button>
{/if}
