<!--
	Switches between the three surfaces this group covers. In the app these are separate places
	(the inbox, Subscriptions and Discover in the sidebar); the tabs only stand in for that here.
-->
<script lang="ts">
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import { surfaces, type Surface } from './publishers-state.svelte';

	let { value = $bindable() }: { value: Surface } = $props();
</script>

<Tabs.Root {value} onValueChange={(next) => (value = next as Surface)}>
	<Tabs.List aria-label="Surface">
		{#each surfaces as surface (surface.value)}
			<Tabs.Trigger value={surface.value} class="max-sm:px-1.5 max-sm:text-xs">
				{surface.label}
			</Tabs.Trigger>
		{/each}
	</Tabs.List>
</Tabs.Root>
