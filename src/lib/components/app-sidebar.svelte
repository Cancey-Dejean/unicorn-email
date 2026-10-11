<script lang="ts">
	import ArchiveIcon from '@tabler/icons-svelte/icons/archive';
	import LayoutDashboardIcon from '@tabler/icons-svelte/icons/layout-dashboard';
	import SendIcon from '@tabler/icons-svelte/icons/send';
	import TemplateIcon from '@tabler/icons-svelte/icons/template';
	import FileIcon from '@tabler/icons-svelte/icons/file';
	import PhotoIcon from '@tabler/icons-svelte/icons/photo';
	import BuildingStoreIcon from '@tabler/icons-svelte/icons/building-store';
	import CompassIcon from '@tabler/icons-svelte/icons/compass';
	import HistoryIcon from '@tabler/icons-svelte/icons/history';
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

	// Placeholder navigation until Clerk and Convex supply real data (Phase 2).
	const user = { name: 'Jane Doe', email: 'jane@example.com', avatar: '' };
	const navSecondary = [
		{ title: 'Settings', url: '#', icon: SettingsIcon },
		{ title: 'Get Help', url: '#', icon: HelpIcon }
	];

	const personas = {
		subscriber: {
			navMain: [
				{ title: 'Inbox', url: '#', icon: InboxIcon, isActive: true, badge: '3' },
				{ title: 'Unread', url: '#', icon: MailIcon, badge: '3' },
				{ title: 'Favorites', url: '#', icon: StarIcon, badge: '2' },
				{ title: 'Archive', url: '#', icon: ArchiveIcon },
				{ title: 'Discover', url: '#', icon: CompassIcon }
			],
			navSecondary: [{ title: 'Subscriptions', url: '#', icon: UsersIcon }, ...navSecondary],
			listLabel: 'Publishers',
			list: [
				'Alder & Oak',
				'Northwind Coffee',
				'Lumen Running',
				'Field Notes Press',
				'Kiln Ceramics',
				'Tidewater Outdoors'
			].map((name) => ({ name, url: '#', icon: BuildingStoreIcon }))
		},
		designer: {
			navMain: [
				{ title: 'Dashboard', url: '#', icon: LayoutDashboardIcon, isActive: true },
				{ title: 'Promotions', url: '#', icon: SendIcon, badge: '3' },
				{ title: 'Templates', url: '#', icon: TemplateIcon },
				{ title: 'Assets', url: '#', icon: PhotoIcon },
				{ title: 'Audience', url: '#', icon: UsersIcon }
			],
			navSecondary,
			listLabel: 'Recent drafts',
			list: ['Holiday gift guide', 'Workshop open day', 'New: walnut side table'].map((name) => ({
				name,
				url: '#',
				icon: FileIcon
			}))
		},
		admin: {
			navMain: [
				{ title: 'Publishers', url: '#', icon: BuildingStoreIcon, isActive: true, badge: '2' },
				{ title: 'Promotions', url: '#', icon: SendIcon },
				{ title: 'Audit log', url: '#', icon: HistoryIcon }
			],
			navSecondary,
			listLabel: 'Waiting for approval',
			list: ['Copper Pot Kitchen', 'Paper Lantern Books'].map((name) => ({
				name,
				url: '#',
				icon: BuildingStoreIcon
			}))
		}
	};

	let {
		persona = 'subscriber',
		...restProps
	}: ComponentProps<typeof Sidebar.Root> & { persona?: keyof typeof personas } = $props();
	const data = $derived(personas[persona]);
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
		<NavDocuments label={data.listLabel} items={data.list} />
		<NavSecondary items={data.navSecondary} class="mt-auto" />
	</Sidebar.Content>
	<Sidebar.Footer>
		<NavUser {user} />
	</Sidebar.Footer>
</Sidebar.Root>
