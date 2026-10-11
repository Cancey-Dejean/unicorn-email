<!-- The dashboard-01 shell with the designer's navigation. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import AppSidebar from '$lib/components/app-sidebar.svelte';
	import SiteHeader from '$lib/components/site-header.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';

	let { title, actions, children }: { title: string; actions?: Snippet; children: Snippet } =
		$props();
</script>

<Sidebar.Provider
	open={false}
	class="h-svh"
	style="--sidebar-width: calc(var(--spacing) * 72); --header-height: calc(var(--spacing) * 12);"
>
	<AppSidebar variant="inset" persona="designer" />
	<Sidebar.Inset class="min-h-0 min-w-0 overflow-hidden">
		<SiteHeader {title}>{@render actions?.()}</SiteHeader>
		<div class="@container/main min-h-0 flex-1 overflow-y-auto">{@render children()}</div>
	</Sidebar.Inset>
</Sidebar.Provider>
