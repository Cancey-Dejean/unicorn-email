'use client';

// 21 Publisher teams and roles · Chosen: option 1, with option 2's tabs
//
// Option 1's one team page: invite on one line at the top, each role a menu that says what it
// allows, and the publisher switcher at the top of the sidebar. Below the invite, option 2's
// tabs: Members as a table with when each person joined, and Invited for the invites still
// waiting, each with Resend email, Copy link and Withdraw. Inviting emails them a link to join
// (React Email, sent through Resend).
//
// Mobbin references (researched through the Mobbin MCP):
// - Lyssna — https://mobbin.com/screens/249efdbd-e4f4-4fc7-a442-97f80c2c9a68
//   Taken: invite as one row above the team, and a role menu where each role says what it can do.
// - Hashnode — https://mobbin.com/screens/fc3b71d9-60d3-4dea-9302-ec5d7b8505e1
//   Taken: Team members and Pending invites as tabs with their counts.
// - Hotjar — https://mobbin.com/screens/7157c63f-ee8e-46ba-851a-4bd2f21a8dd5
//   Taken: the switcher at the top left, listing every place you belong to.
import { useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { Controls, type View } from './parts/controls';
import { InviteActions } from './parts/invite-actions';
import { InviteEmail } from './parts/invite-email';
import { InviteePage } from './parts/invitee-page';
import { withRole, without } from './parts/member-row';
import { PublisherSwitcher } from './parts/publisher-switcher';
import { RoleMenu } from './parts/role-menu';
import {
	initials,
	invitableRoles,
	invites as initialInvites,
	members as initialMembers,
	roleInfo,
	studioPublisher,
	type Invite,
	type Role
} from './parts/team';

export default function TeamPageWithTabs() {
	const [view, setView] = useState<View>('owner');
	const [publisher, setPublisher] = useState(studioPublisher.slug);
	const [members, setMembers] = useState(initialMembers);
	const [invites, setInvites] = useState<Invite[]>(initialInvites);
	const [tab, setTab] = useState('members');
	const [email, setEmail] = useState('');
	const [role, setRole] = useState<Role>('designer');
	const [sent, setSent] = useState<string | null>(null);
	const controls = <Controls view={view} onView={setView} />;
	const manages = view === 'owner';

	if (view === 'email') {
		return (
			<>
				{controls}
				<InviteEmail />
			</>
		);
	}

	if (view === 'invitee') {
		return (
			<>
				{controls}
				<InviteePage />
			</>
		);
	}

	const invite = (event: React.FormEvent) => {
		event.preventDefault();
		if (!email.includes('@')) return;
		setInvites([
			{ id: crypto.randomUUID(), email, role, sent: 'Just now', expires: 'in 14 days' },
			...invites
		]);
		setSent(email);
		setEmail('');
		setTab('invited');
	};

	return (
		<StudioShell
			title="Team"
			sidebarHeader={<PublisherSwitcher current={publisher} onSwitch={setPublisher} />}
		>
			{controls}
			<div className="mx-auto grid max-w-3xl gap-8 p-4 md:p-6">
				<header className="grid gap-1">
					<h2 className="text-lg font-semibold">{studioPublisher.name}’s team</h2>
					<p className="text-sm text-muted-foreground">
						{manages
							? 'Everyone here can work in this studio. What they can do depends on their role.'
							: 'Only the owner and admins can invite people or change roles.'}
					</p>
				</header>

				{manages ? (
					<form onSubmit={invite} className="grid gap-2">
						<label htmlFor="invite-email" className="text-sm font-medium">
							Invite someone
						</label>
						<div className="flex flex-wrap gap-2">
							<Input
								id="invite-email"
								type="email"
								placeholder="name@example.com"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								className="min-w-48 flex-1"
							/>
							<Select
								value={role}
								onValueChange={(value) => setRole(value as Role)}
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
							<Button type="submit">Send invite</Button>
						</div>
						<output className="text-xs text-muted-foreground">
							{sent ? `We emailed ${sent} a link to join. It lasts 14 days.` : roleInfo[role].can}
						</output>
					</form>
				) : null}

				<Tabs value={tab} onValueChange={(value) => setTab(String(value))} className="gap-4">
					<TabsList>
						<TabsTrigger value="members">Members · {members.length}</TabsTrigger>
						{manages ? <TabsTrigger value="invited">Invited · {invites.length}</TabsTrigger> : null}
					</TabsList>
					<TabsContent value="members">
						<table className="w-full text-sm">
							<thead className="text-xs text-muted-foreground">
								<tr className="border-b">
									<th className="py-2 text-start font-medium" colSpan={2}>
										Name
									</th>
									<th className="hidden py-2 text-start font-medium sm:table-cell">Joined</th>
									<th className="py-2 text-end font-medium">Role</th>
								</tr>
							</thead>
							<tbody className="divide-y">
								{members.map((m) => (
									<tr key={m.id}>
										<td className="w-11 py-3" aria-hidden="true">
											<Avatar className="size-8">
												<AvatarFallback className="text-xs">{initials(m.name)}</AvatarFallback>
											</Avatar>
										</td>
										<th scope="row" className="py-3 text-start font-normal">
											<span className="block truncate font-medium">
												{m.you ? `${m.name} (you)` : m.name}
											</span>
											<span className="block truncate text-muted-foreground">{m.email}</span>
										</th>
										<td className="hidden py-3 text-muted-foreground sm:table-cell">{m.joined}</td>
										<td className="py-3 text-end">
											<RoleMenu
												name={m.name}
												role={m.role}
												editable={manages && !m.you}
												onRole={(r) => setMembers(withRole(members, m.id, r))}
												onRemove={() => setMembers(without(members, m.id))}
											/>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</TabsContent>
					<TabsContent value="invited" className="grid gap-1">
						{invites.length === 0 ? (
							<p className="py-6 text-center text-sm text-muted-foreground">No invites waiting.</p>
						) : (
							<>
								<p className="text-xs text-muted-foreground">
									We emailed each of them a link to join. It lasts 14 days.
								</p>
								<ul className="divide-y">
									{invites.map((i) => (
										<li key={i.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
											<div className="grid min-w-0 flex-1">
												<span className="truncate font-medium">{i.email}</span>
												<span className="text-muted-foreground">
													{roleInfo[i.role].label} · sent {i.sent.toLowerCase()} · ends {i.expires}
												</span>
											</div>
											<InviteActions
												email={i.email}
												onWithdraw={() => setInvites(without(invites, i.id))}
											/>
										</li>
									))}
								</ul>
							</>
						)}
					</TabsContent>
				</Tabs>
			</div>
		</StudioShell>
	);
}
