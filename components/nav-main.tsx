'use client';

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
	isActive?: boolean;
	badge?: string;
};

// Email Mark has no compose, so the block's "Quick Create" and mail buttons are gone.
export function NavMain({ items }: { items: NavItem[] }) {
	return (
		<SidebarGroup>
			<SidebarGroupContent>
				<SidebarMenu>
					{items.map((item) => (
						<SidebarMenuItem key={item.title}>
							<SidebarMenuButton isActive={item.isActive} tooltip={item.title}>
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
