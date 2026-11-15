import { describe, expect, test } from 'vite-plus/test';
import { auditCsv, auditCsvName, csvCell, type AuditCsvLine } from './audit-csv';

const verbs = { 'publisher.suspended': 'suspended' } as Record<AuditCsvLine['action'], string>;

describe('the audit log export', () => {
	test('quotes cells and doubles quotes inside them', () => {
		expect(csvCell('Alder & Oak')).toBe('"Alder & Oak"');
		expect(csvCell('The "Autumn" table')).toBe('"The ""Autumn"" table"');
	});

	test('keeps a cell a spreadsheet would run as a formula as text', () => {
		for (const value of ['=HYPERLINK("x")', '+1', '-1', '@SUM(A1)', '\tx', '\rx']) {
			expect(csvCell(value).startsWith(`"'`)).toBe(true);
		}
		expect(csvCell('Spring sale')).toBe('"Spring sale"');
	});

	test('one row per line, in UTC, with the reason and never the note', () => {
		const line = {
			_id: 'a' as AuditCsvLine['_id'],
			_creationTime: Date.UTC(2026, 10, 14, 9, 30, 5),
			actor: 'Morgan Reyes',
			action: 'publisher.suspended',
			target: 'Birch Lane',
			reason: 'Spam or misleading',
			note: 'Call 555 0100'
		} satisfies AuditCsvLine;
		expect(auditCsv([line], verbs)).toBe(
			'"When (UTC)","Who","What","Target","Reason"\r\n' +
				'"2026-11-14 09:30:05","Morgan Reyes","suspended","Birch Lane","Spam or misleading"\r\n'
		);
	});

	test('names the file with the day', () => {
		expect(auditCsvName(new Date(Date.UTC(2026, 10, 15)))).toBe(
			'unicorn-email-audit-log-2026-11-15.csv'
		);
	});
});
