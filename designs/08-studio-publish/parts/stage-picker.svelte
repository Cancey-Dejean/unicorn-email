<!-- Design-review control for jumping to any point in the flow. Not part of the app. -->
<script lang="ts">
	import * as Select from '$lib/components/ui/select/index.js';
	import { stages, type PublishFlow, type Stage } from './publish-flow.svelte';

	let { flow }: { flow: PublishFlow } = $props();
</script>

<Select.Root
	type="single"
	value={flow.stage}
	onValueChange={(value) => (flow.stage = value as Stage)}
>
	<Select.Trigger size="sm" class="w-44 border-dashed bg-background" aria-label="Stage to preview">
		Stage: {stages.find((s) => s.value === flow.stage)?.label}
	</Select.Trigger>
	<Select.Content>
		{#each stages as stage (stage.value)}
			<Select.Item value={stage.value}>{stage.label}</Select.Item>
		{/each}
	</Select.Content>
</Select.Root>
