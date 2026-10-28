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
