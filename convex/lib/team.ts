import type { Doc } from '../_generated/dataModel';

// Publisher teams (issue 69, design 21): the roles and what each may do, in words shared by the
// Team page, the role menus, the invite email and the join page.

export type Role = Doc<'publisherMemberships'>['role'];
export type InvitableRole = Doc<'publisherInvites'>['role'];

/** The roles an invite or a role change can give, in the order the pickers list them. */
export const invitableRoles = [
	'publisher_admin',
	'moderator',
	'designer'
] as const satisfies InvitableRole[];

export const roleInfo: Record<Role, { label: string; can: string; youCan: string }> = {
	owner: {
		label: 'Owner',
		can: 'Everything an admin can, and is the one person who owns the publisher.',
		youCan: 'do everything an admin can'
	},
	publisher_admin: {
		label: 'Admin',
		can: 'Invites and removes people, gets the publisher verified, appeals decisions, and designs.',
		youCan: 'invite and remove people, get the publisher verified, appeal decisions, and design'
	},
	moderator: {
		label: 'Moderator',
		can: 'Answers readers’ reports, and makes, edits and publishes promotions.',
		youCan: 'answer readers’ reports, and make, edit and publish promotions'
	},
	designer: {
		label: 'Designer',
		can: 'Makes, edits and publishes promotions, and sees how they did.',
		youCan: 'make, edit and publish promotions, and see how they did'
	}
};

/** "a designer", "an admin", "the owner". */
export const aRole = (role: Role) =>
	`${role === 'publisher_admin' ? 'an' : role === 'owner' ? 'the' : 'a'} ${roleInfo[role].label.toLowerCase()}`;

/** "As a designer you can …", for the invite email and the join page. */
export const asRole = (role: Role) => `As ${aRole(role)} you can ${roleInfo[role].youCan}.`;

/** How long an invite waits, from when it was last emailed. */
export const inviteLifetimeMs = 14 * 24 * 60 * 60_000;

/** The most invites a publisher can have waiting at once. */
export const maxWaitingInvites = 50;

/** The join page's path for an invite's token. */
export const joinPath = (token: string) => `/join/${token}`;

/** An address as invites store and compare it. */
export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** A plausible address: something@domain.tld, without spaces, at most 254 characters. */
export const isEmail = (email: string) =>
	email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/** A new invite token: 32 random bytes as hex, which nobody can guess. */
export function inviteToken() {
	const bytes = new Uint8Array(32);
	crypto.getRandomValues(bytes);
	return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
