'use client';

// 21 Publisher teams and roles · Option 3: Your publishers
//
// The studio opens on a page of every publisher you belong to, each a card with your role and
// who else is on it; choosing one opens its studio, which is how you switch. Team on a card
// opens a dialog: an invite link for each role to copy and share anywhere, an address field that
// emails one person an invite (React Email, through Resend), and the team with their roles.
//
// Mobbin references (researched through the Mobbin MCP):
// - Webflow — https://mobbin.com/screens/e6ef30e7-d8d2-450f-b039-1fd1ccc0bdd3
//   Taken: the places you belong to as cards on a page of their own.
// - Cohere — https://mobbin.com/screens/375b879f-604c-4ecf-ab68-1e0da1310259
//   Taken: an invite link with its role beside it, above inviting one address with a role.
// - Dub — https://mobbin.com/screens/b810f603-540c-4891-a0f2-9358d8714a58
//   Taken: saying in the dialog how long invites last.
import { ArrowRightIcon, CopyIcon, UsersIcon } from 'lucide-react';
import { useState } from 'react';
import { Avatar, AvatarFallback, AvatarGroup } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { Controls, type View } from './parts/controls';
import { InviteEmail } from './parts/invite-email';
import { InviteePage } from './parts/invitee-page';
import { MemberRow, withRole, without } from './parts/member-row';
import {
	initials,
	invitableRoles,
	inviteLink,
	members as initialMembers,
	roleInfo,
	yourPublishers,
	type Role
} from './parts/team';

const youAre: Record<Role, string> = {
	owner: 'You’re the owner',
	publisher_admin: 'You’re an admin',
	designer: 'You’re a designer'
};

const teamNames = [
	'Maya Lindqvist',
	'Theo Barros',
	'Ines Okafor',
	'Ravi Mehta',
	'Sol Ahn',
	'Kai Dunn'
];

export default function YourPublishers() {
	const [view, setView] = useState<View>('owner');
	const [teamOf, setTeamOf] = useState<string | null>(null);
	const controls = <Controls view={view} onView={setView} />;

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

	// In the designer's view, the same person is a designer at Alder & Oak.
	const list = yourPublishers.map((p) =>
		view === 'designer' && p.publisher.slug === 'alder-oak' ? { ...p, role: 'designer' as Role } : p
	);
	const open = list.find((p) => p.publisher.slug === teamOf);

	return (
		<StudioShell title="Your publishers">
			{controls}
			<div className="mx-auto grid max-w-4xl gap-4 p-4 md:p-6">
				<p className="text-sm text-muted-foreground">
					Choose where to work. You can belong to as many publishers as invite you.
				</p>
				<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{list.map(({ publisher, role, team }) => (
						<li key={publisher.slug} className="grid gap-4 rounded-xl border p-4">
							<div className="flex items-center gap-3">
								<PublisherAvatar publisher={publisher} className="size-10 rounded-lg" />
								<div className="grid min-w-0">
									<span className="truncate font-medium">{publisher.name}</span>
									<span className="text-sm text-muted-foreground">{youAre[role]}</span>
								</div>
							</div>
							<AvatarGroup>
								{teamNames.slice(0, Math.min(team, 4)).map((name) => (
									<Avatar key={name} className="size-7">
										<AvatarFallback className="text-[0.65rem]">{initials(name)}</AvatarFallback>
									</Avatar>
								))}
								{team > 4 ? (
									<span className="ms-2 self-center text-xs text-muted-foreground">
										+{team - 4}
									</span>
								) : null}
							</AvatarGroup>
							<div className="flex gap-2">
								<Button size="sm" className="flex-1">
									Open studio
									<ArrowRightIcon />
								</Button>
								<Button size="sm" variant="outline" onClick={() => setTeamOf(publisher.slug)}>
									<UsersIcon />
									Team
								</Button>
							</div>
						</li>
					))}
				</ul>
			</div>
			<Dialog open={open !== undefined} onOpenChange={(next) => !next && setTeamOf(null)}>
				{open ? <TeamDialog name={open.publisher.name} manages={open.role !== 'designer'} /> : null}
			</Dialog>
		</StudioShell>
	);
}

function TeamDialog({ name, manages }: { name: string; manages: boolean }) {
	const [members, setMembers] = useState(initialMembers);
	const [linkRole, setLinkRole] = useState<Role>('designer');
	const [emailRole, setEmailRole] = useState<Role>('designer');
	const [email, setEmail] = useState('');
	const [invited, setInvited] = useState<string | null>(null);
	const roleItems = invitableRoles.map((r) => ({ value: r, label: roleInfo[r].label }));
	return (
		<DialogContent className="sm:max-w-lg">
			<DialogHeader>
				<DialogTitle>{name}’s team</DialogTitle>
				<DialogDescription>
					{manages
						? 'Invites last 14 days. Share a link anywhere, or email one person theirs. Whoever opens it joins with its role, signing up first if they’re new.'
						: 'Only the owner and admins can invite people or change roles.'}
				</DialogDescription>
			</DialogHeader>
			{manages ? (
				<div className="grid gap-4">
					<div className="grid gap-1.5">
						<span className="text-sm font-medium">Invite link</span>
						<div className="flex gap-2">
							<span className="flex min-w-0 flex-1 items-center rounded-md border bg-muted/40 px-2 font-mono text-xs">
								<span className="truncate">{inviteLink(linkRole)}</span>
							</span>
							<RolePicker
								value={linkRole}
								onChange={setLinkRole}
								items={roleItems}
								label="Link role"
							/>
							<Button size="icon" variant="outline" aria-label="Copy invite link">
								<CopyIcon />
							</Button>
						</div>
					</div>
					<form
						className="grid gap-1.5"
						onSubmit={(event) => {
							event.preventDefault();
							if (!email.includes('@')) return;
							setInvited(email);
							setEmail('');
						}}
					>
						<label htmlFor="team-email" className="text-sm font-medium">
							Or email one person an invite
						</label>
						<div className="flex gap-2">
							<Input
								id="team-email"
								type="email"
								placeholder="name@example.com"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								className="min-w-0 flex-1"
							/>
							<RolePicker
								value={emailRole}
								onChange={setEmailRole}
								items={roleItems}
								label="Role"
							/>
							<Button type="submit">Email invite</Button>
						</div>
						{invited ? (
							<output className="text-xs text-muted-foreground">
								Emailed an invite to {invited}.
							</output>
						) : null}
					</form>
				</div>
			) : null}
			<ul className="max-h-64 divide-y overflow-y-auto">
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
		</DialogContent>
	);
}

function RolePicker({
	value,
	onChange,
	items,
	label
}: {
	value: Role;
	onChange: (role: Role) => void;
	items: { value: Role; label: string }[];
	label: string;
}) {
	return (
		<Select value={value} onValueChange={(v) => onChange(v as Role)} items={items}>
			<SelectTrigger className="w-28" aria-label={label}>
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				{items.map((i) => (
					<SelectItem key={i.value} value={i.value}>
						{i.label}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
