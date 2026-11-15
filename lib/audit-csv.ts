import type { FunctionReturnType } from 'convex/server';
import type { api } from '@/convex/_generated/api';

// Export for the audit log (issue 65, design 17): the filtered lines as CSV. Notes stay out of
// the file, as it leaves the app; the reason is in.

export type AuditCsvLine = FunctionReturnType<typeof api.admin.auditExport>['lines'][number];

/**
 * One cell, quoted. A cell a spreadsheet would read as a formula (starting =, +, -, @, tab or
 * return) gets a leading apostrophe, so a name like `=HYPERLINK(…)` stays text.
 */
export function csvCell(value: string) {
	const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
	return `"${safe.replaceAll('"', '""')}"`;
}

export function auditCsv(lines: AuditCsvLine[], verbs: Record<AuditCsvLine['action'], string>) {
	const rows = [['When (UTC)', 'Who', 'What', 'Target', 'Reason']];
	for (const line of lines) {
		rows.push([
			new Date(line._creationTime).toISOString().replace('T', ' ').slice(0, 19),
			line.actor,
			verbs[line.action],
			line.target,
			line.reason ?? ''
		]);
	}
	return rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

/** The file name, with the day it was made. */
export const auditCsvName = (now = new Date()) =>
	`unicorn-email-audit-log-${now.toISOString().slice(0, 10)}.csv`;
