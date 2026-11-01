'use client';

// The app shell (01, icon sidebar) for the brands pages. Signed out, the sidebar holds only
// Brands, with Sign in and Sign up at its foot. Signed in, Brands takes Discover's place among
// the reader's usual items.
import { InboxIcon, LogInIcon, StoreIcon, UserPlusIcon, UsersIcon } from 'lucide-react';
import { AppSidebar } from '@/components/app-sidebar';
import type { NavItem } from '@/components/nav-main';
import { SiteHeader } from '@/components/site-header';
import {
	SidebarInset,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider
} from '@/components/ui/sidebar';
import type { BrandsState } from './brands-state';

const visitorNav: NavItem[] = [{ title: 'Brands', url: '#', icon: <StoreIcon />, isActive: true }];
const readerNav: NavItem[] = [
	{ title: 'Inbox', url: '#', icon: <InboxIcon />, badge: '3' },
	{ title: 'Brands', url: '#', icon: <StoreIcon />, isActive: true },
	{ title: 'Subscriptions', url: '#', icon: <UsersIcon /> }
];

export function PublicShell({
	state,
	title,
	actions,
	children
}: {
	state: BrandsState;
	title: string;
	actions?: React.ReactNode;
	children: React.ReactNode;
}) {
	return (
		<SidebarProvider
			defaultOpen={false}
			className="h-svh"
			style={
				{
					'--sidebar-width': 'calc(var(--spacing) * 72)',
					'--header-height': 'calc(var(--spacing) * 12)'
				} as React.CSSProperties
			}
		>
			<AppSidebar
				variant="inset"
				navMain={state.signedIn ? readerNav : visitorNav}
				footer={state.signedIn ? undefined : <VisitorFooter state={state} />}
			/>
			<SidebarInset className="min-h-0 min-w-0 overflow-hidden">
				<SiteHeader title={title}>{actions}</SiteHeader>
				<div className="@container/main min-h-0 flex-1 overflow-y-auto">{children}</div>
			</SidebarInset>
		</SidebarProvider>
	);
}

/** In place of the user menu: the two ways in. */
function VisitorFooter({ state }: { state: BrandsState }) {
	return (
		<SidebarMenu>
			<SidebarMenuItem>
				<SidebarMenuButton tooltip="Sign in" onClick={() => state.setViewer('reader')}>
					<LogInIcon />
					<span>Sign in</span>
				</SidebarMenuButton>
			</SidebarMenuItem>
			<SidebarMenuItem>
				<SidebarMenuButton
					tooltip="Sign up"
					className="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
					onClick={() => state.setViewer('reader')}
				>
					<UserPlusIcon />
					<span>Sign up</span>
				</SidebarMenuButton>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}
