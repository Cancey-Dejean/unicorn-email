import { auth } from '@clerk/nextjs/server';
import {
	ActivityIcon,
	InboxIcon,
	InfoIcon,
	LayoutDashboardIcon,
	UserSearchIcon,
	StoreIcon,
	UsersIcon
} from 'lucide-react';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AppSidebar } from '@/components/app-sidebar';
import { AppUser } from '@/components/app-user';
import { ModeratorIcon } from '@/components/moderation/moderator-icon';
import type { NavItem } from '@/components/nav-main';
import { PublisherSwitcher } from '@/components/studio/publisher-switcher';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { VisitorFooter } from '@/components/visitor-footer';
import { type Access, accessFor, getAccess, landingPath } from '@/lib/access';

export type Area = 'inbox' | 'studio' | 'moderation' | 'admin';

/** Who may open each area. Everyone signed in is a subscriber (PLAN.md, "Roles"). */
const allowed: Record<Area, (access: Access) => boolean> = {
	inbox: () => true,
	studio: (access) => access.publisherMember,
	moderation: (access) => access.brandModerator || access.siteModerator || access.superAdmin,
	admin: (access) => access.superAdmin
};

/**
 * The app shell from the chosen direction (designs group 01) around one private area. A
 * persona who may not open `area` is sent to their own landing page. The check reads the
 * request, so it streams in behind a boundary; the Convex functions behind each area check again.
 */
export function AppShell({ area, children }: { area: Area; children: React.ReactNode }) {
	return (
		<ShellFrame>
			<Suspense>
				<GuardedShell area={area}>{children}</GuardedShell>
			</Suspense>
		</ShellFrame>
	);
}

/**
 * The same shell for pages anyone may open, signed in or not: the public brand pages (design
 * 12). Signed out, the sidebar holds only Brands, with Sign in and Sign up at its foot; signed
 * in, it is the usual sidebar. It reads the request, so it streams in behind a boundary.
 */
export function PublicShell({ children }: { children: React.ReactNode }) {
	return (
		<ShellFrame>
			<Suspense>
				<OpenShell>{children}</OpenShell>
			</Suspense>
		</ShellFrame>
	);
}

function ShellFrame({ children }: { children: React.ReactNode }) {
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
			{children}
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

/** The brands directory, which everyone's sidebar has. */
const brandsItem: NavItem = { title: 'Brands', url: '/brands', icon: <StoreIcon /> };

/** The signed-in sidebar. Everyone is a subscriber; the active item follows the current path. */
function navFor(access: Access): NavItem[] {
	const navMain: NavItem[] = [
		{ title: 'Inbox', url: '/inbox', icon: <InboxIcon /> },
		brandsItem,
		{ title: 'Subscriptions', url: '/subscriptions', icon: <UsersIcon /> }
	];
	if (access.publisherMember) {
		navMain.push({ title: 'Studio', url: '/studio', icon: <LayoutDashboardIcon /> });
		navMain.push({ title: 'Activity', url: '/activity', icon: <ActivityIcon /> });
	}
	if (allowed.moderation(access)) {
		navMain.push({
			title: 'Moderator',
			url: '/moderation',
			icon: <ModeratorIcon brand={access.brandModerator} />
		});
	}
	if (access.superAdmin) {
		navMain.push({ title: 'Admin', url: '/admin', icon: <StoreIcon /> });
		navMain.push({ title: 'Users', url: '/users', icon: <UserSearchIcon /> });
	}
	return navMain;
}

/** The guides, for people who run a brand or the site. The page itself opens for anyone signed in. */
function helpFor(access: Access): NavItem[] {
	if (!access.publisherMember && !allowed.moderation(access)) return [];
	return [{ title: 'Guides', url: '/guides', icon: <InfoIcon /> }];
}

function Shell({
	navMain,
	navHelp,
	header,
	footer,
	children
}: {
	navMain: NavItem[];
	navHelp?: NavItem[];
	/** In place of the Unicorn Email mark: the publisher switcher, in the studio and Moderator. */
	header?: React.ReactNode;
	footer: React.ReactNode;
	children: React.ReactNode;
}) {
	return (
		<>
			<AppSidebar
				variant="inset"
				navMain={navMain}
				navHelp={navHelp}
				header={header}
				footer={footer}
			/>
			<SidebarInset className="min-h-0 min-w-0 overflow-hidden">{children}</SidebarInset>
		</>
	);
}

async function GuardedShell({ area, children }: { area: Area; children: React.ReactNode }) {
	const access = await getAccess();
	if (!allowed[area](access)) redirect(landingPath(access));
	return (
		<Shell
			navMain={navFor(access)}
			navHelp={helpFor(access)}
			header={
				area === 'studio' || (area === 'moderation' && access.brandModerator) ? (
					<PublisherSwitcher />
				) : undefined
			}
			footer={<AppUser />}
		>
			{children}
		</Shell>
	);
}

async function OpenShell({ children }: { children: React.ReactNode }) {
	const { userId, getToken } = await auth();
	if (!userId) {
		return (
			<Shell navMain={[brandsItem]} footer={<VisitorFooter />}>
				{children}
			</Shell>
		);
	}
	const access = await accessFor(await getToken({ template: 'convex' }));
	return (
		<Shell navMain={navFor(access)} navHelp={helpFor(access)} footer={<AppUser />}>
			{children}
		</Shell>
	);
}
