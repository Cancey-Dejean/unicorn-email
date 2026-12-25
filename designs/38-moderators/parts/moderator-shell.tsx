'use client';

// The app's shell as a moderator sees it: the Moderator icon in the rail, with a dot while the
// brand has open cases, and Your brand / All brands for someone who has both roles.
import {
	ActivityIcon,
	InboxIcon,
	InfoIcon,
	LayoutDashboardIcon,
	ShieldCheckIcon,
	StoreIcon,
	UserSearchIcon,
	UsersIcon
} from 'lucide-react';
import { AppSidebar } from '@/components/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export type Scope = 'brand' | 'site';

export function ModeratorShell({
	title = 'Moderator',
	active = 'Moderator',
	dot = false,
	admin = false,
	actions,
	children
}: {
	title?: string;
	active?: string;
	/** The brand has open cases. */
	dot?: boolean;
	/** A site admin's rail, with Admin and Users. */
	admin?: boolean;
	actions?: React.ReactNode;
	children: React.ReactNode;
}) {
	const items = [
		{ title: 'Inbox', icon: <InboxIcon /> },
		{ title: 'Brands', icon: <StoreIcon /> },
		{ title: 'Subscriptions', icon: <UsersIcon /> },
		{ title: 'Studio', icon: <LayoutDashboardIcon /> },
		{ title: 'Activity', icon: <ActivityIcon /> },
		...(admin ? [{ title: 'Admin', icon: <StoreIcon /> }] : []),
		{
			title: 'Moderator',
			icon: (
				<span className="relative shrink-0">
					<ShieldCheckIcon className="size-4" />
					{dot ? (
						<span className="absolute -end-0.5 -top-0.5 size-2 rounded-full bg-destructive ring-2 ring-sidebar">
							<span className="sr-only">Open cases</span>
						</span>
					) : null}
				</span>
			)
		},
		...(admin ? [{ title: 'Users', icon: <UserSearchIcon /> }] : [])
	].map((item) => ({ ...item, url: '#', isActive: item.title === active }));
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
				navMain={items}
				navHelp={[{ title: 'Guides', url: '#', icon: <InfoIcon /> }]}
			/>
			<SidebarInset className="min-h-0 min-w-0 overflow-hidden">
				<SiteHeader title={title}>{actions}</SiteHeader>
				<div className="@container/main flex min-h-0 flex-1 flex-col overflow-y-auto">
					{children}
				</div>
			</SidebarInset>
		</SidebarProvider>
	);
}

/** Only for someone who is a Brand Moderator and a Site Moderator. */
export function ScopeTabs({
	scope,
	onScope,
	brand,
	site
}: {
	scope: Scope;
	onScope: (scope: Scope) => void;
	/** How many are waiting in each. */
	brand: number;
	site: number;
}) {
	return (
		<Tabs value={scope} onValueChange={(value) => onScope(value as Scope)}>
			<TabsList aria-label="Whose reports">
				<TabsTrigger value="brand">
					Your brand <span className="text-muted-foreground tabular-nums">{brand}</span>
				</TabsTrigger>
				<TabsTrigger value="site">
					All brands <span className="text-muted-foreground tabular-nums">{site}</span>
				</TabsTrigger>
			</TabsList>
		</Tabs>
	);
}
