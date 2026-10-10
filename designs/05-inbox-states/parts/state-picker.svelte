<!-- Design-review control for stepping through the states. Not part of the app. -->
<script lang="ts">
	import * as Select from '$lib/components/ui/select/index.js';
	import { states } from './states';

	let { value = $bindable() }: { value: string } = $props();
	const current = $derived(states.find((s) => s.key === value));
</script>

<Select.Root type="single" bind:value>
	<Select.Trigger size="sm" class="w-36 sm:w-48" aria-label="State to preview">
		{current?.label}
	</Select.Trigger>
	<Select.Content>
		{#each ['inbox', 'reader'] as area (area)}
			<Select.Group>
				<Select.Label class="capitalize">{area}</Select.Label>
				{#each states.filter((s) => s.area === area) as item (item.key)}
					<Select.Item value={item.key}>{item.label}</Select.Item>
				{/each}
			</Select.Group>
		{/each}
	</Select.Content>
</Select.Root>
