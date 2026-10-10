<!-- The dashboard-01 shell with the sidebar collapsed to icons, as chosen in 01. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import AppSidebar from '$lib/components/app-sidebar.svelte';
	import SiteHeader from '$lib/components/site-header.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';

	let {
		title = 'Inbox',
		actions,
		children
	}: { title?: string; actions?: Snippet; children: Snippet } = $props();
</script>

<Sidebar.Provider
	open={false}
	class="h-svh"
	style="--sidebar-width: calc(var(--spacing) * 72); --header-height: calc(var(--spacing) * 12);"
>
	<AppSidebar variant="inset" />
	<Sidebar.Inset class="min-h-0 min-w-0 overflow-hidden">
		<SiteHeader {title}>{@render actions?.()}</SiteHeader>
		{@render children()}
	</Sidebar.Inset>
</Sidebar.Provider>
