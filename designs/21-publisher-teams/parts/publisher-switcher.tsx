'use client';

// The publisher switcher at the top of the studio's sidebar (Hotjar): the current publisher,
// and in its menu every publisher you belong to with your role there.
import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { roleInfo, yourPublishers } from './team';

export function PublisherSwitcher({
	current,
	onSwitch
}: {
	current: string;
	onSwitch: (slug: string) => void;
}) {
	const here = yourPublishers.find((p) => p.publisher.slug === current) ?? yourPublishers[0]!;
	return (
		<SidebarMenu>
			<SidebarMenuItem>
				<DropdownMenu>
					<DropdownMenuTrigger
						render={<SidebarMenuButton size="lg" className="aria-expanded:bg-muted" />}
					>
						<PublisherAvatar publisher={here.publisher} className="rounded-lg" />
						<span className="grid flex-1 text-start text-sm leading-tight">
							<span className="truncate font-medium">{here.publisher.name}</span>
							<span className="truncate text-xs text-muted-foreground">
								{roleInfo[here.role].label}
							</span>
						</span>
						<ChevronsUpDownIcon className="ms-auto size-4" />
					</DropdownMenuTrigger>
					<DropdownMenuContent className="min-w-64" align="start">
						<DropdownMenuGroup>
							<DropdownMenuLabel>Your publishers</DropdownMenuLabel>
							{yourPublishers.map(({ publisher, role }) => (
								<DropdownMenuItem key={publisher.slug} onClick={() => onSwitch(publisher.slug)}>
									<PublisherAvatar publisher={publisher} className="size-6" />
									<span className="grid flex-1 leading-tight">
										<span>{publisher.name}</span>
										<span className="text-xs text-muted-foreground">{roleInfo[role].label}</span>
									</span>
									{publisher.slug === here.publisher.slug ? <CheckIcon /> : null}
								</DropdownMenuItem>
							))}
						</DropdownMenuGroup>
					</DropdownMenuContent>
				</DropdownMenu>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}
