// Mock content for the admin's user lookup and audit log (issue 65). Users are found and read
// only: nothing here changes an account.
import { auditEvents, type AuditEvent } from '@/designs/mock/admin';
import { publishers } from '@/designs/mock/data';

export type AdminUser = {
	id: string;
	name: string;
	email: string;
	initials: string;
	joined: string;
	/** Publishers they belong to, with their role. */
	memberships: { name: string; role: 'Owner' | 'Designer' }[];
	follows: number;
	reportsMade: number;
	superAdmin?: boolean;
	/** Signed in last. */
	lastSeen: string;
};

export const users: AdminUser[] = [
	{
		id: 'u1',
		name: 'Morgan Reyes',
		email: 'morgan@unicornemail.com',
		initials: 'MR',
		joined: 'Jan 12',
		memberships: [],
		follows: 4,
		reportsMade: 0,
		superAdmin: true,
		lastSeen: 'Today'
	},
	{
		id: 'u2',
		name: 'Hannah Okafor',
		email: 'hannah@alderandoak.com',
		initials: 'HO',
		joined: 'Mar 4',
		memberships: [{ name: publishers.alderOak.name, role: 'Owner' }],
		follows: 11,
		reportsMade: 0,
		lastSeen: 'Today'
	},
	{
		id: 'u3',
		name: 'Theo Lindqvist',
		email: 'theo.l@example.com',
		initials: 'TL',
		joined: 'Mar 18',
		memberships: [
			{ name: publishers.northwind.name, role: 'Designer' },
			{ name: publishers.lumen.name, role: 'Designer' }
		],
		follows: 23,
		reportsMade: 1,
		lastSeen: 'Yesterday'
	},
	{
		id: 'u4',
		name: 'Ava Brooks',
		email: 'ava.brooks@example.com',
		initials: 'AB',
		joined: 'Apr 2',
		memberships: [],
		follows: 37,
		reportsMade: 4,
		lastSeen: 'Oct 30'
	},
	{
		id: 'u5',
		name: 'Kenji Watanabe',
		email: 'kenji@kilnceramics.co',
		initials: 'KW',
		joined: 'Jun 9',
		memberships: [{ name: publishers.kiln.name, role: 'Owner' }],
		follows: 6,
		reportsMade: 0,
		lastSeen: 'Today'
	},
	{
		id: 'u6',
		name: 'Priya Nair',
		email: 'priya@unicornemail.com',
		initials: 'PN',
		joined: 'Jan 12',
		memberships: [],
		follows: 2,
		reportsMade: 0,
		superAdmin: true,
		lastSeen: 'Nov 10'
	}
];

export const findUsers = (query: string) => {
	const q = query.trim().toLowerCase();
	return q
		? users.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
		: users;
};

export const auditActionLabels = {
	approved: 'Approved',
	suspended: 'Suspended',
	reinstated: 'Reinstated',
	removed: 'Took down',
	restored: 'Restored'
} as const;

export type AuditFilter = {
	actor: string | null;
	action: keyof typeof auditActionLabels | null;
	since: 'all' | 'week' | 'month';
};

export const noFilter: AuditFilter = { actor: null, action: null, since: 'all' };

/** The mock days are relative, so "this week" keeps the first three. */
export function filterAudit(filter: AuditFilter): AuditEvent[] {
	return auditEvents.filter(
		(event, i) =>
			(!filter.actor || event.actor === filter.actor) &&
			(!filter.action || event.action === filter.action) &&
			(filter.since === 'all' || (filter.since === 'week' ? i < 2 : i < 4))
	);
}

export const actors = [...new Set(auditEvents.map((e) => e.actor))];

/** The filtered log as CSV, as Export would download it. Notes are left out, as on screen. */
export function auditCsv(events: AuditEvent[]) {
	const rows = [['When', 'Who', 'What', 'Target', 'Reason']];
	for (const e of events) {
		rows.push([
			`${e.day} ${e.time}`,
			e.actor,
			auditActionLabels[e.action],
			e.target,
			e.reason ?? ''
		]);
	}
	return rows
		.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(','))
		.join('\n');
}

export function downloadCsv(events: AuditEvent[]) {
	const url = URL.createObjectURL(new Blob([auditCsv(events)], { type: 'text/csv' }));
	const link = document.createElement('a');
	link.href = url;
	link.download = 'unicorn-email-audit-log.csv';
	link.click();
	URL.revokeObjectURL(url);
}
