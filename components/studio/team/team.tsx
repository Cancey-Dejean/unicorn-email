'use client';

// The studio's Team page (issue 69, design 21, "option 1 with option 2's tabs"). Everyone on the
// team sees it. The owner and admins invite by email and role on one line, change roles from a
// menu that says what each allows, and remove people; invites waiting are under Invited, each
// with Resend email, Copy link and Withdraw. The server checks all of it again.
import { useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import { CheckIcon, ChevronDownIcon, CopyIcon, MailIcon, UserMinusIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { PublisherAvatar } from '@/components/inbox/publisher-avatar';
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
import { Input } from '@/components/ui/input';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import {
	invitableRoles,
	joinPath,
	roleInfo,
	type InvitableRole,
	type Role
} from '@/convex/lib/team';
import { limitReached, planLimitOf } from '@/lib/plans';
import { useStudioPublisher } from '../lists/use-studio-publisher';

const errors: Record<string, string> = {
	INVALID_EMAIL: 'That doesn’t look like an email address.',
	ALREADY_MEMBER: 'They’re already on the team.',
	TOO_MANY_INVITES: 'Fifty invites are waiting already. Withdraw some first.',
	RATE_LIMITED: 'That’s a lot of invites for one hour. Try again a little later.',
	OWNER: 'The owner’s role can’t be changed here.',
	NOT_WAITING: 'That invite isn’t waiting any more.'
};

function messageFor(error: unknown) {
	const full = planLimitOf(error);
	if (full) {
		return `${limitReached(full)}. ${full.limit === 1 ? 'Inviting anyone needs a larger plan.' : 'Free one, or move to a larger plan.'}`;
	}
	return (
		(error instanceof ConvexError && errors[(error.data as { code?: string }).code ?? '']) ||
		'Something went wrong. Try again.'
	);
}

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const dateWithYear = new Intl.DateTimeFormat('en', {
	month: 'short',
	day: 'numeric',
	year: 'numeric'
});
const shortDate = (at: number) =>
	(new Date(at).getFullYear() === new Date().getFullYear() ? dateFormat : dateWithYear).format(at);

const day = 24 * 60 * 60_000;

function endsIn(expiresAt: number) {
	const days = Math.ceil((expiresAt - Date.now()) / day);
	if (days <= 0) return 'expired';
	return days === 1 ? 'ends tomorrow' : `ends in ${days} days`;
}

function sentWhen(at: number) {
	const days = Math.floor((Date.now() - at) / day);
	if (days <= 0) return 'sent today';
	return days === 1 ? 'sent yesterday' : `sent ${days} days ago`;
}

export function Team() {
	const publisher = useStudioPublisher();
	const team = useQuery(api.team.team, publisher ? { publisherId: publisher._id } : 'skip');
	const [tab, setTab] = useState('members');

	if (!publisher || !team) {
		return (
			<div className="mx-auto grid max-w-3xl gap-4 p-4 md:p-6" aria-busy="true">
				<Skeleton className="h-7 w-48" />
				<Skeleton className="h-9" />
				<Skeleton className="h-40" />
			</div>
		);
	}

	return (
		<div className="mx-auto grid max-w-3xl gap-8 p-4 md:p-6">
			<header className="grid gap-1">
				<h2 className="text-lg font-semibold">{team.name}’s team</h2>
				<p className="text-sm text-muted-foreground">
					{team.canManage
						? 'Everyone here can work in this studio. What they can do depends on their role.'
						: 'Only the owner and admins can invite people or change roles.'}
				</p>
			</header>

			{team.canManage ? (
				<InviteForm publisherId={publisher._id} onSent={() => setTab('invited')} />
			) : null}

			<Tabs value={tab} onValueChange={(value) => setTab(String(value))} className="gap-4">
				<TabsList>
					<TabsTrigger value="members">Members · {team.members.length}</TabsTrigger>
					{team.canManage ? (
						<TabsTrigger value="invited">Invited · {team.invites.length}</TabsTrigger>
					) : null}
				</TabsList>
				<TabsContent value="members">
					{/* Fixed, so a long name or address is cut short instead of pushing the role off. */}
					<table className="w-full table-fixed text-sm">
						<thead className="text-xs text-muted-foreground">
							<tr className="border-b">
								<th className="py-2 pe-4 text-start font-medium">Name</th>
								<th className="hidden py-2 pe-4 text-start font-medium sm:table-cell">Email</th>
								<th className="hidden w-28 py-2 pe-4 text-start font-medium sm:table-cell">
									Joined
								</th>
								<th className="w-32 py-2 text-end font-medium">Role</th>
							</tr>
						</thead>
						<tbody className="divide-y">
							{team.members.map((m) => (
								<tr key={m.userId}>
									<th scope="row" className="py-3 pe-4 text-start font-normal">
										<div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3">
											<span className="row-span-2 sm:row-span-1" aria-hidden="true">
												<PublisherAvatar name={m.name} />
											</span>
											<span className="truncate font-medium" title={m.name}>
												{m.you ? `${m.name} (you)` : m.name}
											</span>
											{/* On a phone there's no Email column. */}
											{m.email && m.email !== m.name ? (
												<span className="truncate text-muted-foreground sm:hidden">{m.email}</span>
											) : null}
										</div>
									</th>
									<td
										className="hidden truncate py-3 pe-4 text-muted-foreground sm:table-cell"
										title={m.email ?? undefined}
									>
										{m.email ?? 'No email'}
									</td>
									<td className="hidden py-3 pe-4 whitespace-nowrap text-muted-foreground sm:table-cell">
										{shortDate(m.joinedAt)}
									</td>
									<td className="py-3 text-end">
										<RoleMenu
											publisherId={publisher._id}
											userId={m.userId}
											name={m.name}
											role={m.role}
											editable={team.canManage && !m.you}
										/>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</TabsContent>
				{team.canManage ? (
					<TabsContent value="invited" className="grid gap-1">
						{team.invites.length === 0 ? (
							<p className="py-6 text-center text-sm text-muted-foreground">No invites waiting.</p>
						) : (
							<>
								<p className="text-xs text-muted-foreground">
									We emailed each of them a link to join. It lasts 14 days.
								</p>
								<ul className="divide-y">
									{team.invites.map((i) => (
										<li key={i._id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
											<div className="grid min-w-0 flex-1">
												<span className="truncate font-medium">{i.email}</span>
												<span className="text-muted-foreground">
													{roleInfo[i.role].label} · {sentWhen(i.emailedAt)} · {endsIn(i.expiresAt)}
												</span>
											</div>
											<InviteActions inviteId={i._id} email={i.email} token={i.token} />
										</li>
									))}
								</ul>
							</>
						)}
					</TabsContent>
				) : null}
			</Tabs>
		</div>
	);
}

function InviteForm({
	publisherId,
	onSent
}: {
	publisherId: Id<'publishers'>;
	onSent: () => void;
}) {
	const invite = useMutation(api.team.invite);
	const [email, setEmail] = useState('');
	const [role, setRole] = useState<InvitableRole>('designer');
	const [busy, setBusy] = useState(false);
	const [status, setStatus] = useState<{ sent?: string; error?: string }>({});

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (busy || !email.trim()) return;
		setBusy(true);
		try {
			await invite({ publisherId, email, role });
			setStatus({ sent: email.trim() });
			setEmail('');
			onSent();
		} catch (error) {
			setStatus({ error: messageFor(error) });
		} finally {
			setBusy(false);
		}
	};

	return (
		<form onSubmit={submit} className="grid gap-2">
			<label htmlFor="invite-email" className="text-sm font-medium">
				Invite someone
			</label>
			<div className="flex flex-wrap gap-2">
				<Input
					id="invite-email"
					type="email"
					autoComplete="off"
					placeholder="name@example.com"
					value={email}
					onChange={(e) => setEmail(e.target.value)}
					aria-invalid={status.error ? true : undefined}
					aria-describedby="invite-status"
					className="min-w-48 flex-1"
				/>
				<Select
					value={role}
					onValueChange={(value) => setRole(value as InvitableRole)}
					items={invitableRoles.map((r) => ({ value: r, label: roleInfo[r].label }))}
				>
					<SelectTrigger className="w-32" aria-label="Role">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{invitableRoles.map((r) => (
							<SelectItem key={r} value={r}>
								{roleInfo[r].label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				<Button type="submit" disabled={busy}>
					Send invite
				</Button>
			</div>
			<output
				id="invite-status"
				className={status.error ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}
			>
				{status.error ??
					(status.sent
						? `We emailed ${status.sent} a link to join. It lasts 14 days.`
						: roleInfo[role].can)}
			</output>
		</form>
	);
}

function RoleMenu({
	publisherId,
	userId,
	name,
	role,
	editable
}: {
	publisherId: Id<'publishers'>;
	userId: Id<'users'>;
	name: string;
	role: Role;
	editable: boolean;
}) {
	const setRole = useMutation(api.team.setRole);
	const remove = useMutation(api.team.remove);
	const [error, setError] = useState<string | null>(null);
	if (!editable || role === 'owner') {
		return <span className="text-sm text-muted-foreground">{roleInfo[role].label}</span>;
	}
	const run = (action: Promise<unknown>) =>
		action.then(
			() => setError(null),
			(e: unknown) => setError(messageFor(e))
		);
	return (
		<span className="inline-grid justify-items-end gap-1">
			<DropdownMenu>
				<DropdownMenuTrigger
					render={
						<Button
							size="sm"
							variant="outline"
							aria-label={`${roleInfo[role].label}, ${name}’s role`}
						/>
					}
				>
					{roleInfo[role].label}
					<ChevronDownIcon />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="w-72">
					<DropdownMenuRadioGroup
						value={role}
						onValueChange={(value) =>
							void run(setRole({ publisherId, userId, role: value as InvitableRole }))
						}
					>
						{invitableRoles.map((r) => (
							<DropdownMenuRadioItem key={r} value={r} closeOnClick className="items-start">
								<span className="grid gap-0.5">
									<span className="font-medium">{roleInfo[r].label}</span>
									<span className="text-xs text-muted-foreground">{roleInfo[r].can}</span>
								</span>
							</DropdownMenuRadioItem>
						))}
					</DropdownMenuRadioGroup>
					<DropdownMenuSeparator />
					<DropdownMenuItem
						variant="destructive"
						onClick={() => void run(remove({ publisherId, userId }))}
					>
						<UserMinusIcon />
						Remove from team
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			{error ? (
				<span role="alert" className="text-xs text-destructive">
					{error}
				</span>
			) : null}
		</span>
	);
}

function InviteActions({
	inviteId,
	email,
	token
}: {
	inviteId: Id<'publisherInvites'>;
	email: string;
	token: string;
}) {
	const resend = useMutation(api.team.resend);
	const withdraw = useMutation(api.team.withdraw);
	const [state, setState] = useState<'idle' | 'resent' | 'copied'>('idle');
	const [error, setError] = useState<string | null>(null);

	const again = async () => {
		try {
			await resend({ inviteId });
			setState('resent');
			setError(null);
		} catch (e) {
			setError(messageFor(e));
		}
	};
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(new URL(joinPath(token), location.origin).toString());
			setState('copied');
		} catch {
			setError('Couldn’t copy. Your browser blocked it.');
		}
	};

	return (
		<span className="grid justify-items-end gap-1">
			<span className="flex items-center gap-1">
				<Button size="sm" variant="outline" disabled={state === 'resent'} onClick={again}>
					{state === 'resent' ? <CheckIcon /> : <MailIcon />}
					{state === 'resent' ? 'Emailed again' : 'Resend email'}
				</Button>
				<Button
					size="icon-sm"
					variant="ghost"
					aria-label={state === 'copied' ? 'Copied' : `Copy the invite link for ${email}`}
					onClick={copy}
				>
					{state === 'copied' ? <CheckIcon /> : <CopyIcon />}
				</Button>
				<Button
					size="icon-sm"
					variant="ghost"
					aria-label={`Withdraw the invite to ${email}`}
					onClick={() => withdraw({ inviteId }).catch((e: unknown) => setError(messageFor(e)))}
				>
					<XIcon />
				</Button>
			</span>
			{error ? (
				<span role="alert" className="text-xs text-destructive">
					{error}
				</span>
			) : null}
		</span>
	);
}
