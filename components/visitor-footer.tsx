'use client';

// The signed-out sidebar's foot, in place of the user menu (design 12): Sign in and Sign up,
// each coming back to the page they were opened from.
import { LogInIcon, UserPlusIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { authHref } from '@/lib/auth-links';

export function VisitorFooter() {
	const pathname = usePathname();
	return (
		<SidebarMenu>
			<SidebarMenuItem>
				<SidebarMenuButton tooltip="Sign in" render={<Link href={authHref('sign-in', pathname)} />}>
					<LogInIcon />
					<span>Sign in</span>
				</SidebarMenuButton>
			</SidebarMenuItem>
			<SidebarMenuItem>
				<SidebarMenuButton
					tooltip="Sign up"
					className="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
					render={<Link href={authHref('sign-up', pathname)} />}
				>
					<UserPlusIcon />
					<span>Sign up</span>
				</SidebarMenuButton>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}
