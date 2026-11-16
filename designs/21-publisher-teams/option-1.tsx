'use client';

// 21 Publisher teams and roles · Option 1: One team page
//
// Team in the studio's navigation opens one page: invite at the top (an address and a role on
// one line), the team below with each person's role as a menu that says what the role may do,
// and invites waiting at the foot. The publisher switcher replaces the logo at the top of the
// sidebar. Inviting emails them a link to join (React Email, sent through Resend); each waiting
// invite can be emailed again, or its link copied to send another way.
//
// Mobbin references (researched through the Mobbin MCP):
// - Lyssna — https://mobbin.com/screens/249efdbd-e4f4-4fc7-a442-97f80c2c9a68
//   Taken: invite as one row above the team, and a role menu where each role says what it can do.
// - Loops — https://mobbin.com/screens/653b13b2-4f92-41e9-aaae-68bced1e4eee
//   Taken: a plain list of the team with "(you)" by your own name, and pending invites in it.
// - Hotjar — https://mobbin.com/screens/7157c63f-ee8e-46ba-851a-4bd2f21a8dd5
//   Taken: the switcher at the top left, listing every place you belong to.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { Controls, type View } from './parts/controls';
import { InviteActions } from './parts/invite-actions';
import { InviteEmail } from './parts/invite-email';
import { InviteePage } from './parts/invitee-page';
import { MemberRow, withRole, without } from './parts/member-row';
import { PublisherSwitcher } from './parts/publisher-switcher';
import {
	invitableRoles,
	invites as initialInvites,
	members as initialMembers,
	roleInfo,
	studioPublisher,
	type Invite,
	type Role
} from './parts/team';

export default function OneTeamPage() {
	const [view, setView] = useState<View>('owner');
	const [publisher, setPublisher] = useState(studioPublisher.slug);
	const [members, setMembers] = useState(initialMembers);
	const [invites, setInvites] = useState<Invite[]>(initialInvites);
	const [email, setEmail] = useState('');
	const [role, setRole] = useState<Role>('designer');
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
		setEmail('');
	};

	return (
		<StudioShell
			title="Team"
			sidebarHeader={<PublisherSwitcher current={publisher} onSwitch={setPublisher} />}
		>
			{controls}
			<div className="mx-auto grid max-w-2xl gap-8 p-4 md:p-6">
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
						<p className="text-xs text-muted-foreground">{roleInfo[role].can}</p>
					</form>
				) : null}

				<section aria-labelledby="team" className="grid gap-1">
					<h3 id="team" className="text-sm font-medium">
						{members.length} people
					</h3>
					<ul className="divide-y">
						{members.map((member) => (
							<MemberRow
								key={member.id}
								member={member}
								editable={manages}
								onRole={(r) => setMembers(withRole(members, member.id, r))}
								onRemove={() => setMembers(without(members, member.id))}
							/>
						))}
					</ul>
				</section>

				{manages && invites.length > 0 ? (
					<section aria-labelledby="invited" className="grid gap-1">
						<h3 id="invited" className="text-sm font-medium">
							Invited
						</h3>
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
					</section>
				) : null}
			</div>
		</StudioShell>
	);
}
