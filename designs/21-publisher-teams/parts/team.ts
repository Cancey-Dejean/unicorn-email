// Mock content for the publisher teams designs: the three roles, Alder & Oak's team and
// invites, and the publishers the signed-in designer belongs to.
import { publishers, type Publisher } from '@/designs/mock/data';

export const roles = ['owner', 'publisher_admin', 'designer'] as const;
export type Role = (typeof roles)[number];

/** What each role may do, worded for the role pickers. */
export const roleInfo: Record<Role, { label: string; can: string; youCan: string }> = {
	owner: {
		label: 'Owner',
		can: 'Everything an admin can, and hands the publisher to someone else. One per publisher.',
		youCan: 'do everything an admin can, and hand the publisher to someone else'
	},
	publisher_admin: {
		label: 'Admin',
		can: 'Invites and removes people, gets the publisher verified, appeals decisions, and designs.',
		youCan: 'invite and remove people, get the publisher verified, appeal decisions, and design'
	},
	designer: {
		label: 'Designer',
		can: 'Makes, edits and publishes promotions, and sees their reports.',
		youCan: 'make, edit and publish promotions, and see their reports'
	}
};

/** "As a designer you can …", for the invite email and page. */
export const asRole = (role: Role) =>
	`As ${role === 'publisher_admin' ? 'an' : role === 'owner' ? 'the' : 'a'} ${roleInfo[role].label.toLowerCase()} you can ${roleInfo[role].youCan}.`;

/** The roles someone may give when inviting: never Owner, which is handed over instead. */
export const invitableRoles = ['publisher_admin', 'designer'] as const satisfies readonly Role[];

export type Member = {
	id: string;
	name: string;
	email: string;
	role: Role;
	/** The signed-in person. */
	you?: boolean;
	joined: string;
};

export type Invite = {
	id: string;
	email: string;
	role: Role;
	sent: string;
	/** Invites last 14 days. */
	expires: string;
};

export const studioPublisher = publishers.alderOak;

export const members: Member[] = [
	{
		id: 'm1',
		name: 'Maya Lindqvist',
		email: 'maya@alderandoak.com',
		role: 'owner',
		you: true,
		joined: 'Sep 2'
	},
	{
		id: 'm2',
		name: 'Theo Barros',
		email: 'theo@alderandoak.com',
		role: 'publisher_admin',
		joined: 'Sep 9'
	},
	{
		id: 'm3',
		name: 'Ines Okafor',
		email: 'ines@studio-okafor.com',
		role: 'designer',
		joined: 'Oct 1'
	},
	{
		id: 'm4',
		name: 'Ravi Mehta',
		email: 'ravi@alderandoak.com',
		role: 'designer',
		joined: 'Oct 20'
	}
];

export const invites: Invite[] = [
	{
		id: 'i1',
		email: 'june@lowlight.studio',
		role: 'designer',
		sent: '2 days ago',
		expires: 'in 12 days'
	}
];

/** Every publisher the signed-in person belongs to, with their role there. */
export const yourPublishers: { publisher: Publisher; role: Role; team: number }[] = [
	{ publisher: publishers.alderOak, role: 'owner', team: 4 },
	{ publisher: publishers.kiln, role: 'designer', team: 2 },
	{ publisher: publishers.lumen, role: 'publisher_admin', team: 6 }
];

export const inviteLink = (role: Role) =>
	`https://unicornemail.com/join/alder-oak-${role === 'designer' ? 'k7f2q' : 'r9m4x'}`;

export const initials = (name: string) =>
	name
		.split(/[\s@.]/)
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => part[0]!.toUpperCase())
		.join('');
