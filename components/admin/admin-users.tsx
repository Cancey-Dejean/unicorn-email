'use client';

// User lookup (issue 65), from the chosen design (17, option 2, "Beside each other"): the
// Publishers layout, users down the left with a search box and the chosen one beside them.
// Read only, but for the switch that makes someone a Site Moderator (design 38). Which brands
// someone follows and what they reported stay private: only counts.
// Below md the list and the user take turns.
import { useQuery } from 'convex/react';
import { ArrowLeftIcon, SearchIcon, ShieldCheckIcon, UsersIcon } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { StateMessage } from '@/components/inbox/states';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import type { FunctionReturnType } from 'convex/server';
import type { Id } from '@/convex/_generated/dataModel';
import { initials } from '@/lib/inbox';
import { cn } from '@/lib/utils';
import { AuditLines } from './audit-lines';
import { useReverifiedMutation } from './use-reverified-mutation';
import { roleInfo } from '@/convex/lib/team';

const noUsers = {
	icon: UsersIcon,
	title: 'No one yet',
	description: 'People show up here once they sign up.'
};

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
						<ul className="mt-1 grid grid-cols-1 gap-1">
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
										<span className="min-w-0 flex-1">
											<span className="block truncate text-sm font-medium">{user.name}</span>
											{user.email ? (
												<span className="block truncate text-xs text-muted-foreground">
													{user.email}
												</span>
											) : null}
										</span>
										{user.siteModerator ? <Badge variant="secondary">Moderator</Badge> : null}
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
			{user.superAdmin ? null : <SiteModeratorSwitch key={user._id} user={user} />}
			<section aria-labelledby="user-publishers" className="grid gap-2">
				<h3 id="user-publishers" className="text-sm font-medium">
					Publishers
				</h3>
				{user.memberships.length ? (
					<ul className="divide-y rounded-lg border text-sm">
						{user.memberships.map((m) => (
							<li key={m.publisherId} className="flex justify-between gap-3 p-3">
								<span className="truncate">{m.name}</span>
								<span className="text-muted-foreground">{roleInfo[m.role].label}</span>
							</li>
						))}
					</ul>
				) : (
					<p className="text-sm text-muted-foreground">Not a member of any publisher.</p>
				)}
			</section>
			<p className="text-xs text-muted-foreground">
				Which brands they follow and what they reported stay private; only the counts show here.
			</p>
			{user.superAdmin || user.siteModerator || user.history.length ? (
				<section aria-labelledby="user-history" className="grid gap-3">
					<h3 id="user-history" className="text-sm font-medium">
						What they did for Unicorn Email
					</h3>
					<AuditLines events={user.history} />
				</section>
			) : null}
		</div>
	);
}

type User = NonNullable<FunctionReturnType<typeof api.admin.user>>;

function SiteModeratorSwitch({ user }: { user: User }) {
	const set = useReverifiedMutation(api.admin.setSiteModerator);
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	const brands = user.memberships.map((m) => m.name).join(', ');
	const change = async (on: boolean) => {
		setBusy(true);
		setFailed(false);
		try {
			await set({ userId: user._id, on });
		} catch {
			setFailed(true);
		} finally {
			setBusy(false);
		}
	};
	return (
		<div className="flex items-start justify-between gap-4 rounded-lg border p-4">
			<div className="grid min-w-0 gap-1 text-sm">
				<label htmlFor="site-moderator" className="font-medium">
					Site Moderator
				</label>
				<p id="site-moderator-can" className="text-muted-foreground">
					Decides reports, warnings and held sends for every brand except their own. Can’t verify or
					suspend brands, decide appeals or manage people.
				</p>
				{user.siteModerator && brands ? (
					<p className="text-muted-foreground">
						On the team of {brands}, so they don’t see those reports.
					</p>
				) : null}
				{user.moderatorSince ? (
					<p className="text-xs text-muted-foreground">
						{user.moderatorSince.granted ? 'Given' : 'Taken away'} by {user.moderatorSince.by} on{' '}
						{formatDay(user.moderatorSince.at)}
					</p>
				) : null}
				{failed ? (
					<p role="alert" className="text-xs text-destructive">
						That didn’t go through. Try again.
					</p>
				) : null}
			</div>
			<Switch
				id="site-moderator"
				aria-describedby="site-moderator-can"
				checked={user.siteModerator}
				disabled={busy}
				onCheckedChange={(on) => void change(on)}
			/>
		</div>
	);
}
