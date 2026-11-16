'use client';

// 21 Publisher teams and roles · Option 2: Invite in a side panel
//
// Team keeps a table of people, with a second tab for invites still waiting. Invite member opens
// a side panel: their address, then the role as three described choices, so the choice is made
// knowing what it allows. Sending emails them a link to join (React Email, through Resend), with
// the link to copy as well in case the email goes astray.
// Switching publisher lives in the account menu at the foot of the sidebar.
//
// Mobbin references (researched through the Mobbin MCP):
// - Hashnode — https://mobbin.com/screens/fc3b71d9-60d3-4dea-9302-ec5d7b8505e1
//   Taken: Team members and Pending invites as tabs, with Invite member at the top right.
// - beehiiv — https://mobbin.com/screens/08d14944-4ca3-4dee-a021-18722d5d2abe
//   Taken: inviting in a side panel, each role a choice with a sentence on what it allows.
// - Uxcel — https://mobbin.com/screens/3a8bb4e5-cb7b-4148-a0ca-0b92c38d5a6e
//   Taken: workspaces listed in the account menu with a check by the current one.
import {
	CheckIcon,
	CopyIcon,
	EllipsisVerticalIcon,
	MailIcon,
	LogOutIcon,
	UserPlusIcon
} from 'lucide-react';
import { useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { cn } from '@/lib/utils';
import { Controls, type View } from './parts/controls';
import { InviteActions } from './parts/invite-actions';
import { InviteEmail } from './parts/invite-email';
import { InviteePage } from './parts/invitee-page';
import { RoleMenu } from './parts/role-menu';
import { withRole, without } from './parts/member-row';
import {
	initials,
	invitableRoles,
	inviteLink,
	invites as initialInvites,
	members as initialMembers,
	roleInfo,
	studioPublisher,
	yourPublishers,
	type Invite,
	type Role
} from './parts/team';

export default function InviteInASidePanel() {
	const [view, setView] = useState<View>('owner');
	const [publisher, setPublisher] = useState(studioPublisher.slug);
	const [members, setMembers] = useState(initialMembers);
	const [invites, setInvites] = useState<Invite[]>(initialInvites);
	const [open, setOpen] = useState(false);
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

	return (
		<StudioShell
			title="Team"
			actions={
				manages ? (
					<Button size="sm" onClick={() => setOpen(true)}>
						<UserPlusIcon />
						Invite member
					</Button>
				) : null
			}
			sidebarFooter={<AccountMenu current={publisher} onSwitch={setPublisher} />}
		>
			{controls}
			<div className="mx-auto grid max-w-3xl gap-4 p-4 md:p-6">
				<Tabs defaultValue="members" className="gap-4">
					<TabsList>
						<TabsTrigger value="members">Members · {members.length}</TabsTrigger>
						{manages ? <TabsTrigger value="invited">Invited · {invites.length}</TabsTrigger> : null}
					</TabsList>
					<TabsContent value="members">
						<table className="w-full text-sm">
							<thead className="text-start text-xs text-muted-foreground">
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
						{manages ? null : (
							<p className="mt-4 text-sm text-muted-foreground">
								Only the owner and admins can invite people or change roles.
							</p>
						)}
					</TabsContent>
					<TabsContent value="invited">
						{invites.length === 0 ? (
							<p className="py-6 text-center text-sm text-muted-foreground">No invites waiting.</p>
						) : (
							<ul className="divide-y text-sm">
								{invites.map((i) => (
									<li key={i.id} className="flex flex-wrap items-center gap-3 py-3">
										<span className="grid min-w-0 flex-1">
											<span className="truncate font-medium">{i.email}</span>
											<span className="text-muted-foreground">
												{roleInfo[i.role].label} · ends {i.expires}
											</span>
										</span>
										<InviteActions
											email={i.email}
											onWithdraw={() => setInvites(without(invites, i.id))}
										/>
									</li>
								))}
							</ul>
						)}
					</TabsContent>
				</Tabs>
			</div>
			<InviteSheet
				open={open}
				onOpenChange={setOpen}
				onInvite={(email, role) =>
					setInvites([
						{ id: crypto.randomUUID(), email, role, sent: 'Just now', expires: 'in 14 days' },
						...invites
					])
				}
			/>
		</StudioShell>
	);
}

function InviteSheet({
	open,
	onOpenChange,
	onInvite
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onInvite: (email: string, role: Role) => void;
}) {
	const [email, setEmail] = useState('');
	const [role, setRole] = useState<Role>('designer');
	const [sent, setSent] = useState<string | null>(null);
	const close = (next: boolean) => {
		onOpenChange(next);
		if (!next) {
			setSent(null);
			setEmail('');
		}
	};
	return (
		<Sheet open={open} onOpenChange={close}>
			<SheetContent className="sm:max-w-md">
				<SheetHeader>
					<SheetTitle>{sent ? 'Invite sent' : `Invite to ${studioPublisher.name}`}</SheetTitle>
					<SheetDescription>
						{sent
							? `We emailed ${sent} a link to join. It lasts 14 days. If it doesn’t arrive, copy the link and send it another way.`
							: 'They join once they accept, signing up first if they’re new.'}
					</SheetDescription>
				</SheetHeader>
				{sent ? (
					<div className="grid gap-3 px-4">
						<div className="flex min-w-0 items-center gap-2 rounded-md border bg-muted/40 p-2 text-sm">
							<span className="min-w-0 flex-1 truncate font-mono text-xs">{inviteLink(role)}</span>
							<Button size="sm" variant="outline">
								<CopyIcon />
								Copy
							</Button>
						</div>
					</div>
				) : (
					<form
						id="invite"
						className="grid gap-5 px-4"
						onSubmit={(event) => {
							event.preventDefault();
							if (!email.includes('@')) return;
							onInvite(email, role);
							setSent(email);
						}}
					>
						<div className="grid gap-1.5">
							<Label htmlFor="invite-email">Email</Label>
							<Input
								id="invite-email"
								type="email"
								placeholder="name@example.com"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
							/>
						</div>
						<fieldset className="grid gap-2">
							<legend className="mb-1.5 text-sm font-medium">Role</legend>
							{invitableRoles.map((r) => (
								<label
									key={r}
									htmlFor={`role-${r}`}
									className={cn(
										'grid cursor-pointer grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 rounded-lg border p-3 text-sm',
										role === r && 'border-primary bg-muted/40'
									)}
								>
									<input
										id={`role-${r}`}
										type="radio"
										name="role"
										value={r}
										checked={role === r}
										onChange={() => setRole(r)}
										className="row-span-2 mt-1 accent-primary"
									/>
									<span className="font-medium">{roleInfo[r].label}</span>
									<span className="col-start-2 text-muted-foreground">{roleInfo[r].can}</span>
								</label>
							))}
							<p className="text-xs text-muted-foreground">
								Owner isn’t offered: the owner hands the publisher over from Settings.
							</p>
						</fieldset>
					</form>
				)}
				<SheetFooter>
					{sent ? (
						<Button variant="outline" onClick={() => setSent(null)}>
							Invite someone else
						</Button>
					) : (
						<Button type="submit" form="invite">
							<MailIcon />
							Send invite
						</Button>
					)}
				</SheetFooter>
			</SheetContent>
		</Sheet>
	);
}

/** The account menu at the foot of the sidebar, with your publishers in it (Uxcel). */
function AccountMenu({ current, onSwitch }: { current: string; onSwitch: (slug: string) => void }) {
	const here = yourPublishers.find((p) => p.publisher.slug === current) ?? yourPublishers[0]!;
	return (
		<SidebarMenu>
			<SidebarMenuItem>
				<DropdownMenu>
					<DropdownMenuTrigger
						render={<SidebarMenuButton size="lg" className="aria-expanded:bg-muted" />}
					>
						<PublisherAvatar publisher={here.publisher} className="rounded-lg" />
						<span className="grid flex-1 text-start text-sm leading-tight">
							<span className="truncate font-medium">Maya Lindqvist</span>
							<span className="truncate text-xs text-muted-foreground">
								{here.publisher.name} · {roleInfo[here.role].label}
							</span>
						</span>
						<EllipsisVerticalIcon className="ms-auto size-4" />
					</DropdownMenuTrigger>
					<DropdownMenuContent className="min-w-60" side="right" align="end">
						<DropdownMenuGroup>
							<DropdownMenuLabel>Work as</DropdownMenuLabel>
							{yourPublishers.map(({ publisher, role }) => (
								<DropdownMenuItem key={publisher.slug} onClick={() => onSwitch(publisher.slug)}>
									<PublisherAvatar publisher={publisher} className="size-6" />
									<span className="grid flex-1 leading-tight">
										<span>{publisher.name}</span>
										<span className="text-xs text-muted-foreground">{roleInfo[role].label}</span>
									</span>
									{publisher.slug === here.publisher.slug ? <CheckIcon /> : null}
								</DropdownMenuItem>
							))}
						</DropdownMenuGroup>
						<DropdownMenuSeparator />
						<DropdownMenuItem>
							<LogOutIcon />
							Log out
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}
