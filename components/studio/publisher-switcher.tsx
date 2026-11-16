'use client';

// The publisher switcher at the top of the studio's sidebar (issue 69, design 21): the publisher
// the studio acts for and your role there, and in its menu every publisher you belong to.
import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react';
import { AppMark } from '@/components/app-sidebar';
import { PublisherAvatar } from '@/components/inbox/publisher-avatar';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar
} from '@/components/ui/sidebar';
import { roleInfo } from '@/convex/lib/team';
import { chooseStudioPublisher, useStudioPublishers } from './lists/use-studio-publisher';

export function PublisherSwitcher() {
	const { isMobile } = useSidebar();
	const studio = useStudioPublishers();
	if (!studio?.current) return <AppMark />;
	const { publishers, current } = studio;
	return (
		<SidebarMenu>
			<SidebarMenuItem>
				<DropdownMenu>
					<DropdownMenuTrigger
						render={
							<SidebarMenuButton
								size="lg"
								tooltip={current.name}
								className="aria-expanded:bg-muted"
								aria-label={`Working as ${current.name}. Switch publisher`}
							/>
						}
					>
						<PublisherAvatar name={current.name} className="rounded-lg" />
						<span className="grid flex-1 text-start text-sm leading-tight">
							<span className="truncate font-medium">{current.name}</span>
							<span className="truncate text-xs text-muted-foreground">
								{roleInfo[current.role].label}
							</span>
						</span>
						<ChevronsUpDownIcon className="ms-auto size-4" />
					</DropdownMenuTrigger>
					<DropdownMenuContent
						className="min-w-64"
						align="start"
						side={isMobile ? 'bottom' : 'right'}
					>
						<DropdownMenuGroup>
							<DropdownMenuLabel>Your publishers</DropdownMenuLabel>
							{publishers.map((p) => (
								<DropdownMenuItem key={p._id} onClick={() => chooseStudioPublisher(p._id)}>
									<PublisherAvatar name={p.name} className="size-6" />
									<span className="grid flex-1 leading-tight">
										<span>{p.name}</span>
										<span className="text-xs text-muted-foreground">{roleInfo[p.role].label}</span>
									</span>
									{p._id === current._id ? <CheckIcon aria-label="Current" /> : null}
								</DropdownMenuItem>
							))}
						</DropdownMenuGroup>
					</DropdownMenuContent>
				</DropdownMenu>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}
