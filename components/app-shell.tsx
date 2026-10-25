import { CompassIcon, InboxIcon, LayoutDashboardIcon, StoreIcon, UsersIcon } from 'lucide-react';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AppSidebar } from '@/components/app-sidebar';
import { AppUser } from '@/components/app-user';
import type { NavItem } from '@/components/nav-main';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { type Access, getAccess, landingPath } from '@/lib/access';

export type Area = 'inbox' | 'studio' | 'admin';

/** Who may open each area. Everyone signed in is a subscriber (PLAN.md, "Roles"). */
const allowed: Record<Area, (access: Access) => boolean> = {
	inbox: () => true,
	studio: (access) => access.publisherMember,
	admin: (access) => access.superAdmin
};

/**
 * The app shell from the chosen direction (designs group 01) around one private area. A
 * persona who may not open `area` is sent to their own landing page. The check reads the
 * request, so it streams in behind a boundary; the Convex functions behind each area check again.
 */
export function AppShell({ area, children }: { area: Area; children: React.ReactNode }) {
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
			<Suspense>
				<GuardedShell area={area}>{children}</GuardedShell>
			</Suspense>
		</SidebarProvider>
	);
}

/**
 * The same check without the shell, for full-screen pages in an area (the studio editor). It
 * reads the request, so render it inside a Suspense boundary.
 */
export async function AreaGuard({ area, children }: { area: Area; children: React.ReactNode }) {
	const access = await getAccess();
	if (!allowed[area](access)) redirect(landingPath(access));
	return children;
}

async function GuardedShell({ area, children }: { area: Area; children: React.ReactNode }) {
	const access = await getAccess();
	if (!allowed[area](access)) redirect(landingPath(access));

	// Everyone is a subscriber; the active item follows the current path.
	const navMain: NavItem[] = [
		{ title: 'Inbox', url: '/inbox', icon: <InboxIcon /> },
		{ title: 'Discover', url: '/discover', icon: <CompassIcon /> },
		{ title: 'Subscriptions', url: '/subscriptions', icon: <UsersIcon /> }
	];
	if (access.publisherMember) {
		navMain.push({ title: 'Studio', url: '/studio', icon: <LayoutDashboardIcon /> });
	}
	if (access.superAdmin) {
		navMain.push({ title: 'Admin', url: '/admin', icon: <StoreIcon /> });
	}

	return (
		<>
			<AppSidebar variant="inset" navMain={navMain} footer={<AppUser />} />
			<SidebarInset className="min-h-0 min-w-0 overflow-hidden">{children}</SidebarInset>
		</>
	);
}
