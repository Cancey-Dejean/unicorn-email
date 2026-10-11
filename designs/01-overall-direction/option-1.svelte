<!--
	01 Overall direction · Option 1: Workhorse inbox

	Mobbin references (researched through the Mobbin MCP):
	- Notion Mail — https://mobbin.com/screens/6cbf9d6c-b0d2-4d89-9ee5-57bbd6fec0cf
	  Taken: neutral three-region layout, single-line rows, reading pane on the right.
	- Superhuman Mail — https://mobbin.com/screens/e0c1b181-0384-4e82-b424-397a5b7a10f2
	  Taken: date-grouped list, sender column ahead of subject, very low chrome.
-->
<script lang="ts">
	import InboxIcon from '@lucide/svelte/icons/inbox';
	import MailIcon from '@lucide/svelte/icons/mail';
	import StarIcon from '@lucide/svelte/icons/star';
	import ArchiveIcon from '@lucide/svelte/icons/archive';
	import UsersIcon from '@lucide/svelte/icons/users';
	import * as Resizable from '$lib/components/ui/resizable/index.js';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import { favoriteCount, publisherNames, unreadCount } from '$designs/mock/data';
	import MessageList from './parts/message-list.svelte';
	import ReadingPane from './parts/reading-pane.svelte';

	const folders = [
		{ name: 'Inbox', icon: InboxIcon, count: unreadCount, active: true },
		{ name: 'Unread', icon: MailIcon, count: unreadCount },
		{ name: 'Favorites', icon: StarIcon, count: favoriteCount },
		{ name: 'Archive', icon: ArchiveIcon }
	];
</script>

<Sidebar.Provider class="h-svh">
	<Sidebar.Root collapsible="none" class="border-r">
		<Sidebar.Header>
			<div class="flex items-center gap-2 px-2 py-1.5">
				<span
					class="grid size-6 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground"
				>
					E
				</span>
				<span class="font-semibold">Email Mark</span>
			</div>
			<Sidebar.Input placeholder="Search" aria-label="Search inbox" />
		</Sidebar.Header>
		<Sidebar.Content>
			<Sidebar.Group>
				<Sidebar.Menu>
					{#each folders as folder (folder.name)}
						<Sidebar.MenuItem>
							<Sidebar.MenuButton isActive={folder.active}>
								<folder.icon /><span>{folder.name}</span>
							</Sidebar.MenuButton>
							{#if folder.count}<Sidebar.MenuBadge>{folder.count}</Sidebar.MenuBadge>{/if}
						</Sidebar.MenuItem>
					{/each}
				</Sidebar.Menu>
			</Sidebar.Group>
			<Sidebar.Group>
				<Sidebar.GroupLabel>Publishers</Sidebar.GroupLabel>
				<Sidebar.Menu>
					{#each publisherNames as publisher (publisher)}
						<Sidebar.MenuItem>
							<Sidebar.MenuButton><span>{publisher}</span></Sidebar.MenuButton>
						</Sidebar.MenuItem>
					{/each}
				</Sidebar.Menu>
			</Sidebar.Group>
		</Sidebar.Content>
		<Sidebar.Footer>
			<Sidebar.Menu>
				<Sidebar.MenuItem>
					<Sidebar.MenuButton><UsersIcon /><span>Subscriptions</span></Sidebar.MenuButton>
				</Sidebar.MenuItem>
			</Sidebar.Menu>
		</Sidebar.Footer>
	</Sidebar.Root>

	<Sidebar.Inset class="min-w-0">
		<Resizable.PaneGroup direction="horizontal">
			<Resizable.Pane defaultSize={50} minSize={30}><MessageList /></Resizable.Pane>
			<Resizable.Handle aria-label="Resize panels" />
			<Resizable.Pane defaultSize={50} minSize={30}><ReadingPane /></Resizable.Pane>
		</Resizable.PaneGroup>
	</Sidebar.Inset>
</Sidebar.Provider>
