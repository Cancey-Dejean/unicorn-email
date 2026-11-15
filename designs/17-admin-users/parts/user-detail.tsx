// One user, read only: who they are, what they belong to and do, and what admins have done
// that concerns them. The same in every option.
import { ShieldCheckIcon } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import type { AdminUser } from './users';

export function UserDetail({ user }: { user: AdminUser }) {
	return (
		<div className="grid gap-5">
			<div className="flex items-center gap-3">
				<Avatar className="size-11">
					<AvatarFallback>{user.initials}</AvatarFallback>
				</Avatar>
				<div className="min-w-0">
					<h2 className="flex items-center gap-2 font-semibold">
						{user.name}
						{user.superAdmin ? (
							<Badge variant="outline" className="gap-1">
								<ShieldCheckIcon />
								Admin
							</Badge>
						) : null}
					</h2>
					<p className="truncate text-sm text-muted-foreground">{user.email}</p>
				</div>
			</div>
			<dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
				<div>
					<dt className="text-xs text-muted-foreground">Joined</dt>
					<dd>{user.joined}</dd>
				</div>
				<div>
					<dt className="text-xs text-muted-foreground">Last seen</dt>
					<dd>{user.lastSeen}</dd>
				</div>
				<div>
					<dt className="text-xs text-muted-foreground">Follows</dt>
					<dd className="tabular-nums">{user.follows}</dd>
				</div>
				<div>
					<dt className="text-xs text-muted-foreground">Reports made</dt>
					<dd className="tabular-nums">{user.reportsMade}</dd>
				</div>
			</dl>
			<section aria-labelledby={`${user.id}-publishers`} className="grid gap-2">
				<h3 id={`${user.id}-publishers`} className="text-sm font-medium">
					Publishers
				</h3>
				{user.memberships.length ? (
					<ul className="divide-y rounded-lg border text-sm">
						{user.memberships.map((m) => (
							<li key={m.name} className="flex justify-between p-3">
								{m.name}
								<span className="text-muted-foreground">{m.role}</span>
							</li>
						))}
					</ul>
				) : (
					<p className="text-sm text-muted-foreground">Not a member of any publisher.</p>
				)}
			</section>
			<p className="text-xs text-muted-foreground">
				Read only. Which brands they follow and what they reported stay private; only the counts
				show here.
			</p>
		</div>
	);
}
