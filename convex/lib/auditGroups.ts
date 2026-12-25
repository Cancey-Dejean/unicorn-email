import { v } from 'convex/values';

// The audit log's filters (issue 65, design 17): actions grouped by what they act on, so the
// log can be narrowed to one kind of decision. Shared by the queries and the sheet's toggles.

export const auditGroups = {
	publishers: [
		'publisher.approved',
		'publisher.declined',
		'publisher.suspended',
		'publisher.reinstated'
	],
	verification: ['publisher.verified', 'publisher.unverified', 'verification.declined'],
	sends: ['send.approved', 'send.rejected', 'send.reopened', 'update.approved', 'update.rejected'],
	promotions: ['promotion.removed', 'promotion.restored', 'promotion.kept', 'promotion.reopened'],
	appeals: ['appeal.upheld', 'appeal.reversed']
} as const;

export type AuditGroup = keyof typeof auditGroups;

export const auditGroupLabels: Record<AuditGroup, string> = {
	publishers: 'Publishers',
	verification: 'Verification',
	sends: 'Sends',
	promotions: 'Promotions',
	appeals: 'Appeals'
};

export const auditGroup = v.union(
	v.literal('publishers'),
	v.literal('verification'),
	v.literal('sends'),
	v.literal('promotions'),
	v.literal('appeals')
);

/** The most lines one export holds; narrow the filters to get older ones. */
export const maxAuditExport = 5000;
