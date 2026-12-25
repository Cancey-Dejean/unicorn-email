'use client';

// The Team page (21) with Moderator between Admin and Designer. The same in every option: the role
// menu was settled there, and this only adds a role to it.
import { ChevronDownIcon } from 'lucide-react';
import { useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { initials, members, studioPublisher } from '@/designs/21-publisher-teams/parts/team';
import { ModeratorShell } from './moderator-shell';

const teamRoles = [
	{
		value: 'publisher_admin',
		label: 'Admin',
		can: 'Invites and removes people, gets the brand verified, appeals decisions, moderates and designs.'
	},
	{
		value: 'moderator',
		label: 'Moderator',
		can: 'Answers reports about your promotions, and makes and publishes them too.'
	},
	{
		value: 'designer',
		label: 'Designer',
		can: 'Makes, edits and publishes promotions. Doesn’t see reports from readers.'
	}
];

export function TeamPage() {
	const [roles, setRoles] = useState<Record<string, string>>({
		m2: 'publisher_admin',
		m3: 'moderator',
		m4: 'designer'
	});
	return (
		<ModeratorShell title="Team" active="Studio" dot>
			<div className="mx-auto grid w-full max-w-3xl gap-6 p-4 md:p-6">
				<header className="grid gap-1">
					<h2 className="text-lg font-semibold">{studioPublisher.name}’s team</h2>
					<p className="text-sm text-muted-foreground">
						Give someone you trust the Moderator role to answer reports for you.
					</p>
				</header>
				<ul className="divide-y text-sm">
					{members.map((m) => (
						<li key={m.id} className="flex items-center gap-3 py-3">
							<Avatar className="size-8">
								<AvatarFallback className="text-xs">{initials(m.name)}</AvatarFallback>
							</Avatar>
							<span className="min-w-0 flex-1">
								<span className="block truncate font-medium">
									{m.you ? `${m.name} (you)` : m.name}
								</span>
								<span className="block truncate text-muted-foreground">{m.email}</span>
							</span>
							{m.role === 'owner' ? (
								<span className="text-muted-foreground">Owner</span>
							) : (
								<DropdownMenu>
									<DropdownMenuTrigger
										render={
											<Button
												size="sm"
												variant="outline"
												aria-label={`${teamRoles.find((r) => r.value === roles[m.id])?.label}, ${m.name}’s role`}
											/>
										}
									>
										{teamRoles.find((r) => r.value === roles[m.id])?.label}
										<ChevronDownIcon />
									</DropdownMenuTrigger>
									<DropdownMenuContent align="end" className="w-72">
										<DropdownMenuRadioGroup
											value={roles[m.id]}
											onValueChange={(value) => setRoles({ ...roles, [m.id]: String(value) })}
										>
											{teamRoles.map((r) => (
												<DropdownMenuRadioItem
													key={r.value}
													value={r.value}
													className="items-start"
												>
													<span className="grid gap-0.5">
														<span className="font-medium">{r.label}</span>
														<span className="text-xs text-muted-foreground">{r.can}</span>
													</span>
												</DropdownMenuRadioItem>
											))}
										</DropdownMenuRadioGroup>
									</DropdownMenuContent>
								</DropdownMenu>
							)}
						</li>
					))}
				</ul>
			</div>
		</ModeratorShell>
	);
}
