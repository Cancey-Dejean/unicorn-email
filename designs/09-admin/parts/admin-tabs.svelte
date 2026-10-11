<!--
	Switches between the surfaces this group covers. In the app these are the sidebar's Publishers,
	Promotions and Audit log links; the tabs only stand in for that here.
-->
<script lang="ts" module>
	export const adminSurfaces = ['Publishers', 'Promotions', 'Audit log'] as const;
	export type AdminSurface = (typeof adminSurfaces)[number];
</script>

<script lang="ts">
	import * as Tabs from '$lib/components/ui/tabs/index.js';

	let { value = $bindable() }: { value: AdminSurface } = $props();
</script>

<Tabs.Root {value} onValueChange={(next) => (value = next as AdminSurface)}>
	<Tabs.List aria-label="Surface">
		{#each adminSurfaces as surface (surface)}
			<Tabs.Trigger value={surface} class="max-sm:px-1.5 max-sm:text-xs">{surface}</Tabs.Trigger>
		{/each}
	</Tabs.List>
</Tabs.Root>
