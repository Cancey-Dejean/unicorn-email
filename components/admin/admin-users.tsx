'use client';

// User lookup (issue 65), from the chosen design (17, option 2, "Beside each other"): the
// Publishers layout, users down the left with a search box and the chosen one beside them.
// Read only. Which brands someone follows and what they reported stay private: only counts.
// Below md the list and the user take turns.
import { useQuery } from 'convex/react';
import { ArrowLeftIcon, SearchIcon, ShieldCheckIcon, UsersIcon } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { StateMessage } from '@/components/inbox/states';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { initials } from '@/lib/inbox';
import { cn } from '@/lib/utils';
import { AuditLines } from './audit-lines';

const noUsers = {
	icon: UsersIcon,
	title: 'No one yet',
	description: 'People show up here once they sign up.'
};

const roleLabels = { owner: 'Owner', designer: 'Designer' } as const;

const formatDay = (time: number) =>
	new Date(time).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export function AdminUsers() {
	const [search, setSearch] = useState('');
	const deferred = useDeferredValue(search);
	const result = useQuery(api.admin.users, { search: deferred });
	const [selectedId, setSelectedId] = useState<Id<'users'> | null>(null);
	const [picked, setPicked] = useState(false);
	const users = result?.users;
	const selected = users?.find((u) => u._id === selectedId) ?? users?.[0];

	return (
		<div className="flex min-h-0 flex-1">
			<nav
				aria-label="Users"
				className={cn(
					'w-full shrink-0 overflow-y-auto p-2 md:w-72 md:border-e',
					picked && 'max-md:hidden'
				)}
			>
				<div className="relative p-1">
					<SearchIcon className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
					<Input
						type="search"
						className="ps-8"
						placeholder="Name or email"
						aria-label="Search users"
						value={search}
						onChange={(event) => setSearch(event.target.value)}
					/>
				</div>
				{users === undefined ? (
					<div className="space-y-2 p-2" aria-busy="true">
						<output className="sr-only">Loading users…</output>
						{Array.from({ length: 6 }, (_, index) => (
							<Skeleton key={index} className="h-12 w-full" />
						))}
					</div>
				) : users.length === 0 ? (
					search.trim() ? (
						<p className="p-3 text-sm text-muted-foreground">No one matches “{search.trim()}”.</p>
					) : (
						<StateMessage words={noUsers} />
					)
				) : (
					<>
						<ul className="mt-1 grid gap-1">
							{users.map((user) => (
								<li key={user._id}>
									<button
										type="button"
										aria-current={user._id === selected?._id ? 'true' : undefined}
										className="flex w-full items-center gap-3 rounded-md p-2 text-start outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=true]:bg-accent"
										onClick={() => {
											setSelectedId(user._id);
											setPicked(true);
										}}
									>
										<Avatar className="size-8">
											<AvatarFallback className="text-xs">{initials(user.name)}</AvatarFallback>
										</Avatar>
										<span className="min-w-0">
											<span className="block truncate text-sm font-medium">{user.name}</span>
											{user.email ? (
												<span className="block truncate text-xs text-muted-foreground">
													{user.email}
												</span>
											) : null}
										</span>
									</button>
								</li>
							))}
						</ul>
						{result?.more ? (
							<p className="p-3 text-xs text-muted-foreground">
								Showing the first {users.length}. Search to find others.
							</p>
						) : null}
					</>
				)}
			</nav>
			<section
				aria-label="User"
				className={cn('min-w-0 flex-1 overflow-y-auto', !picked && 'max-md:hidden')}
			>
				<div className="mx-auto max-w-2xl p-4 md:p-8">
					<Button
						variant="ghost"
						size="sm"
						className="mb-4 md:hidden"
						onClick={() => setPicked(false)}
					>
						<ArrowLeftIcon className="rtl:rotate-180" />
						Users
					</Button>
					{selected ? <UserDetail userId={selected._id} /> : null}
				</div>
			</section>
		</div>
	);
}

function UserDetail({ userId }: { userId: Id<'users'> }) {
	const user = useQuery(api.admin.user, { userId });
	if (user === undefined) {
		return (
			<div className="grid gap-4" aria-busy="true">
				<output className="sr-only">Loading user…</output>
				<Skeleton className="h-12 w-2/3" />
				<Skeleton className="h-16 w-full" />
				<Skeleton className="h-24 w-full" />
			</div>
		);
	}
	if (user === null) {
		return <p className="text-sm text-muted-foreground">This account no longer exists.</p>;
	}
	return (
		<div className="grid gap-6">
			<div className="flex items-center gap-3">
				<Avatar className="size-11">
					<AvatarFallback>{initials(user.name)}</AvatarFallback>
				</Avatar>
				<div className="min-w-0">
					<h2 className="flex flex-wrap items-center gap-2 font-semibold">
						{user.name}
						{user.superAdmin ? (
							<Badge variant="outline" className="gap-1">
								<ShieldCheckIcon />
								Admin
							</Badge>
						) : null}
					</h2>
					{user.email ? (
						<p className="truncate text-sm text-muted-foreground">{user.email}</p>
					) : null}
				</div>
			</div>
			<dl className="grid grid-cols-3 gap-4 text-sm">
				<div>
					<dt className="text-xs text-muted-foreground">Joined</dt>
					<dd>{formatDay(user.joinedAt)}</dd>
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
			<section aria-labelledby="user-publishers" className="grid gap-2">
				<h3 id="user-publishers" className="text-sm font-medium">
					Publishers
				</h3>
				{user.memberships.length ? (
					<ul className="divide-y rounded-lg border text-sm">
						{user.memberships.map((m) => (
							<li key={m.publisherId} className="flex justify-between gap-3 p-3">
								<span className="truncate">{m.name}</span>
								<span className="text-muted-foreground">{roleLabels[m.role]}</span>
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
			{user.superAdmin || user.history.length ? (
				<section aria-labelledby="user-history" className="grid gap-3">
					<h3 id="user-history" className="text-sm font-medium">
						What they did as an admin
					</h3>
					<AuditLines events={user.history} />
				</section>
			) : null}
		</div>
	);
}
