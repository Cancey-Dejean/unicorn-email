'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
	SidebarGroup,
	SidebarGroupContent,
	SidebarMenu,
	SidebarMenuBadge,
	SidebarMenuButton,
	SidebarMenuItem
} from '@/components/ui/sidebar';

export type NavItem = {
	title: string;
	url: string;
	icon?: React.ReactNode;
	/** Defaults to whether the current path is `url` or below it. */
	isActive?: boolean;
	badge?: string;
};

// Unicorn Email has no compose, so the block's "Quick Create" and mail buttons are gone.
export function NavMain({ items, className }: { items: NavItem[]; className?: string }) {
	const pathname = usePathname();
	const isActive = (item: NavItem) =>
		item.isActive ??
		(item.url !== '#' && (pathname === item.url || pathname.startsWith(`${item.url}/`)));
	return (
		<SidebarGroup className={className}>
			<SidebarGroupContent>
				<SidebarMenu>
					{items.map((item) => (
						<SidebarMenuItem key={item.title}>
							<SidebarMenuButton
								isActive={isActive(item)}
								tooltip={item.title}
								// The /design prototype uses '#' placeholders; real routes render as links.
								render={item.url === '#' ? undefined : <Link href={item.url} />}
							>
								{item.icon}
								<span>{item.title}</span>
							</SidebarMenuButton>
							{item.badge ? <SidebarMenuBadge>{item.badge}</SidebarMenuBadge> : null}
						</SidebarMenuItem>
					))}
				</SidebarMenu>
			</SidebarGroupContent>
		</SidebarGroup>
	);
}
