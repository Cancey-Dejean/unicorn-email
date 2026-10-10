<script lang="ts">
	import ArchiveIcon from '@tabler/icons-svelte/icons/archive';
	import BuildingStoreIcon from '@tabler/icons-svelte/icons/building-store';
	import CompassIcon from '@tabler/icons-svelte/icons/compass';
	import HelpIcon from '@tabler/icons-svelte/icons/help';
	import InboxIcon from '@tabler/icons-svelte/icons/inbox';
	import MailIcon from '@tabler/icons-svelte/icons/mail';
	import SettingsIcon from '@tabler/icons-svelte/icons/settings';
	import StarIcon from '@tabler/icons-svelte/icons/star';
	import UsersIcon from '@tabler/icons-svelte/icons/users';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import NavDocuments from './nav-documents.svelte';
	import NavMain from './nav-main.svelte';
	import NavSecondary from './nav-secondary.svelte';
	import NavUser from './nav-user.svelte';
	import type { ComponentProps } from 'svelte';

	// Placeholder subscriber navigation until Clerk and Convex supply real data (Phase 2).
	const data = {
		user: {
			name: 'Jane Doe',
			email: 'jane@example.com',
			avatar: ''
		},
		navMain: [
			{ title: 'Inbox', url: '#', icon: InboxIcon, isActive: true, badge: '3' },
			{ title: 'Unread', url: '#', icon: MailIcon, badge: '3' },
			{ title: 'Favorites', url: '#', icon: StarIcon, badge: '2' },
			{ title: 'Archive', url: '#', icon: ArchiveIcon },
			{ title: 'Discover', url: '#', icon: CompassIcon }
		],
		navSecondary: [
			{ title: 'Subscriptions', url: '#', icon: UsersIcon },
			{ title: 'Settings', url: '#', icon: SettingsIcon },
			{ title: 'Get Help', url: '#', icon: HelpIcon }
		],
		publishers: [
			'Alder & Oak',
			'Northwind Coffee',
			'Lumen Running',
			'Field Notes Press',
			'Kiln Ceramics',
			'Tidewater Outdoors'
		].map((name) => ({ name, url: '#', icon: BuildingStoreIcon }))
	};

	let { ...restProps }: ComponentProps<typeof Sidebar.Root> = $props();
</script>

<Sidebar.Root collapsible="icon" {...restProps}>
	<Sidebar.Header>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton size="lg" tooltipContent="Email Mark">
					<span
						class="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground"
					>
						E
					</span>
					<span class="text-base font-semibold">Email Mark</span>
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Header>
	<Sidebar.Content>
		<NavMain items={data.navMain} />
		<NavDocuments label="Publishers" items={data.publishers} />
		<NavSecondary items={data.navSecondary} class="mt-auto" />
	</Sidebar.Content>
	<Sidebar.Footer>
		<NavUser user={data.user} />
	</Sidebar.Footer>
</Sidebar.Root>
