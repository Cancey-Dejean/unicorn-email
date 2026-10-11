<!--
	01 Overall direction · CHOSEN: option 1 with the icon sidebar of option 3

	Mobbin references (researched through the Mobbin MCP):
	- Notion Mail — https://mobbin.com/screens/6cbf9d6c-b0d2-4d89-9ee5-57bbd6fec0cf
	  Taken: neutral three-region layout, single-line rows, reading pane on the right.
	- Superhuman Mail — https://mobbin.com/screens/e0c1b181-0384-4e82-b424-397a5b7a10f2
	  Taken: date-grouped list, sender column ahead of subject, very low chrome.
	- Givingli — https://mobbin.com/screens/17d1e6c9-66db-464a-bb1f-19b076c63b76
	  Taken: narrow icon navigation in place of a full text sidebar.

	Built on the shadcn-svelte `dashboard-01` block: its AppSidebar (collapsed to icons by default,
	expandable from the toggle or Cmd/Ctrl+B), SiteHeader and inset layout form the app shell.
-->
<script lang="ts">
	import AppSidebar from '$lib/components/app-sidebar.svelte';
	import SiteHeader from '$lib/components/site-header.svelte';
	import * as Resizable from '$lib/components/ui/resizable/index.js';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import InboxFilters from './parts/inbox-filters.svelte';
	import MessageList from './parts/message-list.svelte';
	import ReadingPane from './parts/reading-pane.svelte';
</script>

<Sidebar.Provider
	open={false}
	class="h-svh"
	style="--sidebar-width: calc(var(--spacing) * 72); --header-height: calc(var(--spacing) * 12);"
>
	<AppSidebar variant="inset" />
	<Sidebar.Inset class="min-h-0 min-w-0 overflow-hidden">
		<SiteHeader title="Inbox"><InboxFilters showSearch /></SiteHeader>
		<Resizable.PaneGroup direction="horizontal" class="min-h-0 flex-1">
			<Resizable.Pane defaultSize={50} minSize={30}>
				<MessageList showHeader={false} />
			</Resizable.Pane>
			<Resizable.Handle aria-label="Resize panels" />
			<Resizable.Pane defaultSize={50} minSize={30}><ReadingPane /></Resizable.Pane>
		</Resizable.PaneGroup>
	</Sidebar.Inset>
</Sidebar.Provider>
