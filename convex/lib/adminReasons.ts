import { minorReasons } from './reportRouting';

// Reasons offered when a SuperAdmin suspends a publisher or takes down a promotion (design 09).
// Shared by the admin functions and the reason dialog, so both accept the same list.

export const adminReasons = [
	'Spam or misleading',
	'Harmful or unsafe content',
	'Impersonation',
	'Legal request',
	'Other'
] as const;

export type AdminReason = (typeof adminReasons)[number];

/** Longest note an admin can add to a reason. */
export const maxAdminNoteLength = 500;

export const isAdminReason = (value: unknown): value is AdminReason =>
	adminReasons.some((reason) => reason === value);

// What a subscriber can report a promotion for (issue 54). The minor ones go to the brand first
// (design 38, `reportRouting.ts`). Older reports may say "Spam or misleading".

export const reportReasons = [
	...minorReasons,
	'Scam or misleading',
	'Harmful or unsafe content',
	'Impersonation',
	'Other'
] as const;

export type ReportReason = (typeof reportReasons)[number];

/** Longest note a subscriber can add to a report. */
export const maxReportNoteLength = 500;

export const isReportReason = (value: unknown): value is ReportReason =>
	reportReasons.some((reason) => reason === value);
