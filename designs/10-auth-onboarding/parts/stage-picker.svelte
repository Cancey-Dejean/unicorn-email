<!-- Design-review control for jumping to any screen in the flow. Not part of the app. -->
<script lang="ts">
	import * as Select from '$lib/components/ui/select/index.js';
	import { stages, type AuthFlow, type Stage } from './auth-flow.svelte';

	let { flow }: { flow: AuthFlow } = $props();
</script>

<div class="fixed right-3 bottom-3 z-40">
	<Select.Root
		type="single"
		value={flow.stage}
		onValueChange={(value) => (flow.stage = value as Stage)}
	>
		<Select.Trigger size="sm" class="border-dashed bg-background" aria-label="Screen to preview">
			Screen: {stages.find((s) => s.value === flow.stage)?.label}
		</Select.Trigger>
		<Select.Content>
			{#each stages as stage (stage.value)}
				<Select.Item value={stage.value}>{stage.label}</Select.Item>
			{/each}
		</Select.Content>
	</Select.Root>
</div>
