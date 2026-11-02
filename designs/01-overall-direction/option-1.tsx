// 01 Overall direction · Option 1: Workhorse inbox
//
// Mobbin references (researched through the Mobbin MCP):
// - Notion Mail — https://mobbin.com/screens/6cbf9d6c-b0d2-4d89-9ee5-57bbd6fec0cf
//   Taken: neutral three-region layout, single-line rows, reading pane on the right.
// - Superhuman Mail — https://mobbin.com/screens/e0c1b181-0384-4e82-b424-397a5b7a10f2
//   Taken: date-grouped list, sender column ahead of subject, very low chrome.
import { ArchiveIcon, InboxIcon, MailIcon, StarIcon, UsersIcon } from 'lucide-react';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarInput,
	SidebarInset,
	SidebarMenu,
	SidebarMenuBadge,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider
} from '@/components/ui/sidebar';
import { favoriteCount, publisherNames, unreadCount } from '@/designs/mock/data';
import { MessageList } from './parts/message-list';
import { ReadingPane } from './parts/reading-pane';

const folders = [
	{ name: 'Inbox', icon: <InboxIcon />, count: unreadCount, active: true },
	{ name: 'Unread', icon: <MailIcon />, count: unreadCount },
	{ name: 'Favorites', icon: <StarIcon />, count: favoriteCount },
	{ name: 'Archive', icon: <ArchiveIcon /> }
];

export default function WorkhorseInbox() {
	return (
		<SidebarProvider className="h-svh">
			<Sidebar collapsible="none" className="border-e">
				<SidebarHeader>
					<div className="flex items-center gap-2 px-2 py-1.5">
						<span className="grid size-6 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
							U
						</span>
						<span className="font-semibold">Unicorn Email</span>
					</div>
					<SidebarInput placeholder="Search" aria-label="Search inbox" />
				</SidebarHeader>
				<SidebarContent>
					<SidebarGroup>
						<SidebarMenu>
							{folders.map((folder) => (
								<SidebarMenuItem key={folder.name}>
									<SidebarMenuButton isActive={folder.active}>
										{folder.icon}
										<span>{folder.name}</span>
									</SidebarMenuButton>
									{folder.count ? <SidebarMenuBadge>{folder.count}</SidebarMenuBadge> : null}
								</SidebarMenuItem>
							))}
						</SidebarMenu>
					</SidebarGroup>
					<SidebarGroup>
						<SidebarGroupLabel>Publishers</SidebarGroupLabel>
						<SidebarMenu>
							{publisherNames.map((publisher) => (
								<SidebarMenuItem key={publisher}>
									<SidebarMenuButton>
										<span>{publisher}</span>
									</SidebarMenuButton>
								</SidebarMenuItem>
							))}
						</SidebarMenu>
					</SidebarGroup>
				</SidebarContent>
				<SidebarFooter>
					<SidebarMenu>
						<SidebarMenuItem>
							<SidebarMenuButton>
								<UsersIcon />
								<span>Subscriptions</span>
							</SidebarMenuButton>
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarFooter>
			</Sidebar>

			<SidebarInset className="min-w-0">
				<ResizablePanelGroup orientation="horizontal">
					<ResizablePanel defaultSize="50" minSize="30">
						<MessageList />
					</ResizablePanel>
					<ResizableHandle aria-label="Resize panels" />
					<ResizablePanel defaultSize="50" minSize="30">
						<ReadingPane />
					</ResizablePanel>
				</ResizablePanelGroup>
			</SidebarInset>
		</SidebarProvider>
	);
}
