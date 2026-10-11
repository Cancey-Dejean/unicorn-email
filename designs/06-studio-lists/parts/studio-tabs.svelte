<!--
	Switches between the surfaces this group covers. In the app these are the sidebar's Dashboard,
	Promotions and Templates links; the tabs only stand in for that here.
-->
<script lang="ts" module>
	export const studioSurfaces = ['Dashboard', 'Promotions', 'Templates'] as const;
	export type StudioSurface = (typeof studioSurfaces)[number];
</script>

<script lang="ts">
	import * as Tabs from '$lib/components/ui/tabs/index.js';

	let { value = $bindable() }: { value: StudioSurface } = $props();
</script>

<Tabs.Root {value} onValueChange={(next) => (value = next as StudioSurface)}>
	<Tabs.List aria-label="Surface">
		{#each studioSurfaces as surface (surface)}
			<Tabs.Trigger value={surface} class="max-sm:px-1.5 max-sm:text-xs">{surface}</Tabs.Trigger>
		{/each}
	</Tabs.List>
</Tabs.Root>
