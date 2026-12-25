'use client';

import {
	ArchiveIcon,
	CircleHelpIcon,
	CompassIcon,
	FileIcon,
	HistoryIcon,
	ImageIcon,
	InboxIcon,
	LayoutDashboardIcon,
	LayoutTemplateIcon,
	MailIcon,
	SendIcon,
	SettingsIcon,
	StarIcon,
	StoreIcon,
	UsersIcon
} from 'lucide-react';
import { NavDocuments } from '@/components/nav-documents';
import { NavMain, type NavItem } from '@/components/nav-main';
import { NavSecondary } from '@/components/nav-secondary';
import { NavUser } from '@/components/nav-user';
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem
} from '@/components/ui/sidebar';

// Placeholder navigation until Clerk and Convex supply real data.
const user = { name: 'Jane Doe', email: 'jane@example.com', avatar: '' };

const navSecondary = [
	{ title: 'Settings', url: '#', icon: <SettingsIcon /> },
	{ title: 'Get Help', url: '#', icon: <CircleHelpIcon /> }
];

const listItem = (icon: React.ReactNode) => (name: string) => ({ name, url: '#', icon });

const personas = {
	subscriber: {
		navMain: [
			{ title: 'Inbox', url: '#', icon: <InboxIcon />, isActive: true, badge: '3' },
			{ title: 'Unread', url: '#', icon: <MailIcon />, badge: '3' },
			{ title: 'Favorites', url: '#', icon: <StarIcon />, badge: '2' },
			{ title: 'Archive', url: '#', icon: <ArchiveIcon /> },
			{ title: 'Discover', url: '#', icon: <CompassIcon /> }
		],
		navSecondary: [{ title: 'Subscriptions', url: '#', icon: <UsersIcon /> }, ...navSecondary],
		listLabel: 'Publishers',
		list: [
			'Alder & Oak',
			'Northwind Coffee',
			'Lumen Running',
			'Field Notes Press',
			'Kiln Ceramics',
			'Tidewater Outdoors'
		].map(listItem(<StoreIcon />))
	},
	designer: {
		navMain: [
			{ title: 'Dashboard', url: '#', icon: <LayoutDashboardIcon />, isActive: true },
			{ title: 'Promotions', url: '#', icon: <SendIcon />, badge: '3' },
			{ title: 'Templates', url: '#', icon: <LayoutTemplateIcon /> },
			{ title: 'Assets', url: '#', icon: <ImageIcon /> },
			{ title: 'Audience', url: '#', icon: <UsersIcon /> }
		],
		navSecondary,
		listLabel: 'Recent drafts',
		list: ['Holiday gift guide', 'Workshop open day', 'New: walnut side table'].map(
			listItem(<FileIcon />)
		)
	},
	admin: {
		navMain: [
			{ title: 'Publishers', url: '#', icon: <StoreIcon />, isActive: true, badge: '2' },
			{ title: 'Promotions', url: '#', icon: <SendIcon /> },
			{ title: 'Audit log', url: '#', icon: <HistoryIcon /> }
		],
		navSecondary,
		listLabel: 'Waiting for approval',
		list: ['Copper Pot Kitchen', 'Paper Lantern Books'].map(listItem(<StoreIcon />))
	}
} satisfies Record<
	string,
	{
		navMain: NavItem[];
		navSecondary: typeof navSecondary;
		listLabel: string;
		list: { name: string; url: string; icon: React.ReactNode }[];
	}
>;

export type Persona = keyof typeof personas;

/** The icon sidebar from the `dashboard-01` block, with navigation for one persona. */
export function AppSidebar({
	persona = 'subscriber',
	navMain,
	navHelp,
	header,
	footer,
	...props
}: React.ComponentProps<typeof Sidebar> & {
	persona?: Persona;
	/** Real navigation for the app. Replaces the persona's mock lists, which only /design shows. */
	navMain?: NavItem[];
	/** Help, at the foot of the real navigation. */
	navHelp?: NavItem[];
	/** Replaces the Unicorn Email mark at the top, as a publisher switcher does. */
	header?: React.ReactNode;
	/** Replaces the placeholder user menu. */
	footer?: React.ReactNode;
}) {
	const data = personas[persona];
	return (
		<Sidebar collapsible="icon" {...props}>
			<SidebarHeader>{header ?? <AppMark />}</SidebarHeader>
			<SidebarContent>
				{navMain ? (
					<>
						<NavMain items={navMain} />
						{navHelp?.length ? <NavMain items={navHelp} className="mt-auto" /> : null}
					</>
				) : (
					<>
						<NavMain items={data.navMain} />
						<NavDocuments label={data.listLabel} items={data.list} />
						<NavSecondary items={data.navSecondary} className="mt-auto" />
					</>
				)}
			</SidebarContent>
			<SidebarFooter>{footer ?? <NavUser user={user} />}</SidebarFooter>
		</Sidebar>
	);
}

/** The Unicorn Email mark at the top of the sidebar. */
export function AppMark() {
	return (
		<SidebarMenu>
			<SidebarMenuItem>
				<SidebarMenuButton size="lg" tooltip="Unicorn Email">
					<span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
						U
					</span>
					<span className="text-base font-semibold">Unicorn Email</span>
				</SidebarMenuButton>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}
