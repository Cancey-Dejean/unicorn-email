<!--
	01 Overall direction · CHOSEN: option 1 with the icon sidebar of option 3

	Mobbin references (researched through the Mobbin MCP):
	- Notion Mail — https://mobbin.com/screens/6cbf9d6c-b0d2-4d89-9ee5-57bbd6fec0cf
	  Taken: neutral three-region layout, single-line rows, reading pane on the right.
	- Superhuman Mail — https://mobbin.com/screens/e0c1b181-0384-4e82-b424-397a5b7a10f2
	  Taken: date-grouped list, sender column ahead of subject, very low chrome.
	- Givingli — https://mobbin.com/screens/17d1e6c9-66db-464a-bb1f-19b076c63b76
	  Taken: narrow icon navigation in place of a full text sidebar.

	Built on the shadcn-svelte Sidebar in its icon-collapsed state, so the rail can expand to the
	full sidebar (with the publisher list) from the toggle or Cmd/Ctrl+B.
-->
<script lang="ts">
	import InboxIcon from '@lucide/svelte/icons/inbox';
	import MailIcon from '@lucide/svelte/icons/mail';
	import StarIcon from '@lucide/svelte/icons/star';
	import ArchiveIcon from '@lucide/svelte/icons/archive';
	import CompassIcon from '@lucide/svelte/icons/compass';
	import UsersIcon from '@lucide/svelte/icons/users';
	import * as Avatar from '$lib/components/ui/avatar/index.js';
	import * as Resizable from '$lib/components/ui/resizable/index.js';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import { favoriteCount, publishers, unreadCount } from '$designs/mock/data';
	import MessageList from './parts/message-list.svelte';
	import ReadingPane from './parts/reading-pane.svelte';

	const folders = [
		{ name: 'Inbox', icon: InboxIcon, count: unreadCount, active: true },
		{ name: 'Unread', icon: MailIcon, count: unreadCount },
		{ name: 'Favorites', icon: StarIcon, count: favoriteCount },
		{ name: 'Archive', icon: ArchiveIcon },
		{ name: 'Discover', icon: CompassIcon }
	];
</script>

<Sidebar.Provider open={false} class="h-svh">
	<Sidebar.Root collapsible="icon">
		<Sidebar.Header>
			<Sidebar.Menu>
				<Sidebar.MenuItem>
					<Sidebar.MenuButton size="lg" tooltipContent="Email Mark">
						<span
							class="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground"
						>
							E
						</span>
						<span class="font-semibold">Email Mark</span>
					</Sidebar.MenuButton>
				</Sidebar.MenuItem>
			</Sidebar.Menu>
		</Sidebar.Header>
		<Sidebar.Content>
			<Sidebar.Group>
				<Sidebar.Menu>
					{#each folders as folder (folder.name)}
						<Sidebar.MenuItem>
							<Sidebar.MenuButton isActive={folder.active} tooltipContent={folder.name}>
								<folder.icon /><span>{folder.name}</span>
							</Sidebar.MenuButton>
							{#if folder.count}<Sidebar.MenuBadge>{folder.count}</Sidebar.MenuBadge>{/if}
						</Sidebar.MenuItem>
					{/each}
				</Sidebar.Menu>
			</Sidebar.Group>
			<Sidebar.Group class="group-data-[collapsible=icon]:hidden">
				<Sidebar.GroupLabel>Publishers</Sidebar.GroupLabel>
				<Sidebar.Menu>
					{#each publishers as publisher (publisher)}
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
					<Sidebar.MenuButton tooltipContent="Subscriptions">
						<UsersIcon /><span>Subscriptions</span>
					</Sidebar.MenuButton>
				</Sidebar.MenuItem>
				<Sidebar.MenuItem>
					<Sidebar.MenuButton size="lg" tooltipContent="Jane Doe">
						<Avatar.Root class="size-8 rounded-lg">
							<Avatar.Fallback class="rounded-lg text-xs">JD</Avatar.Fallback>
						</Avatar.Root>
						<span>Jane Doe</span>
					</Sidebar.MenuButton>
				</Sidebar.MenuItem>
			</Sidebar.Menu>
		</Sidebar.Footer>
		<Sidebar.Rail />
	</Sidebar.Root>

	<Sidebar.Inset class="h-svh min-w-0">
		<Resizable.PaneGroup direction="horizontal">
			<Resizable.Pane defaultSize={50} minSize={30}>
				<MessageList showSearch>
					{#snippet leading()}<Sidebar.Trigger class="-ml-1" />{/snippet}
				</MessageList>
			</Resizable.Pane>
			<Resizable.Handle />
			<Resizable.Pane defaultSize={50} minSize={30}><ReadingPane /></Resizable.Pane>
		</Resizable.PaneGroup>
	</Sidebar.Inset>
</Sidebar.Provider>
