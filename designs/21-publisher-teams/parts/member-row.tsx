'use client';

// One person on the team: avatar, name and email, and their role.
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { RoleMenu } from './role-menu';
import { initials, type Member, type Role } from './team';

export function MemberRow({
	member,
	editable,
	onRole,
	onRemove
}: {
	member: Member;
	editable: boolean;
	onRole: (role: Role) => void;
	onRemove: () => void;
}) {
	return (
		<li className="flex items-center gap-3 py-3">
			<Avatar className="size-9">
				<AvatarFallback className="text-xs">{initials(member.name)}</AvatarFallback>
			</Avatar>
			<div className="grid min-w-0 flex-1 text-sm">
				<span className="truncate font-medium">
					{member.name}
					{member.you ? <span className="font-normal text-muted-foreground"> (you)</span> : null}
				</span>
				<span className="truncate text-muted-foreground">{member.email}</span>
			</div>
			<RoleMenu
				name={member.name}
				role={member.role}
				editable={editable && !member.you}
				onRole={onRole}
				onRemove={onRemove}
			/>
		</li>
	);
}

/** The list with one member's role changed, for the designs' local state. */
export const withRole = (list: Member[], id: string, role: Role) =>
	list.map((m) => (m.id === id ? { ...m, role } : m));

/** The list without one member. */
export const without = <T extends { id: string }>(list: T[], id: string) =>
	list.filter((m) => m.id !== id);
