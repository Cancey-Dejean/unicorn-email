'use client';

// A member's role as a menu: each role with what it may do, and Remove at the foot (Lyssna). The
// owner's row and a viewer who can't manage the team show the role as plain text.
import { ChevronDownIcon, UserMinusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { invitableRoles, roleInfo, type Role } from './team';

export function RoleMenu({
	name,
	role,
	editable,
	onRole,
	onRemove
}: {
	name: string;
	role: Role;
	editable: boolean;
	onRole: (role: Role) => void;
	onRemove: () => void;
}) {
	if (!editable || role === 'owner') {
		return <span className="text-sm text-muted-foreground">{roleInfo[role].label}</span>;
	}
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={<Button size="sm" variant="outline" aria-label={`${name}’s role`} />}
			>
				{roleInfo[role].label}
				<ChevronDownIcon />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-72">
				<DropdownMenuRadioGroup value={role} onValueChange={(value) => onRole(value as Role)}>
					{invitableRoles.map((r) => (
						<DropdownMenuRadioItem key={r} value={r} className="items-start">
							<span className="grid gap-0.5">
								<span className="font-medium">{roleInfo[r].label}</span>
								<span className="text-xs text-muted-foreground">{roleInfo[r].can}</span>
							</span>
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
				<DropdownMenuSeparator />
				<DropdownMenuItem variant="destructive" onClick={onRemove}>
					<UserMinusIcon />
					Remove from team
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
