// Who looks at a reader's report first (design 38). Minor ones go to the brand as a case, which it
// closes or sends on; anything serious goes straight to Unicorn Email, and the brand isn't told.
// Client-safe: no server imports.
import { minimumCohort } from './analytics';

/** Reasons a brand can put right itself. */
export const minorReasons = [
	'Wrong price or offer',
	'Broken or hard to read',
	'Not what I followed for'
] as const;

export const isMinorReason = (reason: string) =>
	(minorReasons as readonly string[]).includes(reason);

const day = 24 * 60 * 60_000;

/** How many days a brand has to close a case before it goes to Unicorn Email by itself. */
export const caseDays = 3;
export const caseLifetimeMs = caseDays * day;

/** How many more readers reporting it, after the brand closed the case, send it on. */
export const reportsAfterClosing = 3;

/** Longest reply that closes a case, or message sent on with one. */
export const maxCaseReplyLength = 500;

/**
 * Whether a report goes to the brand first. Not for a brand that isn't verified or is suspended,
 * nor for a promotion so few people got that the brand could guess who reported it.
 */
export const goesToBrand = (report: {
	reason: string;
	verified: boolean;
	active: boolean;
	delivered: number;
}) =>
	isMinorReason(report.reason) &&
	report.verified &&
	report.active &&
	report.delivered >= minimumCohort;

/** The start of the day, in UTC: all a brand is told about when a report was made. */
export const dayOf = (at: number) => Math.floor(at / day) * day;

/** Days until `dueDay`, the start of the day a case is due: 0 on the day itself. */
export const daysLeft = (dueDay: number, now = Date.now()) =>
	Math.max(0, (dueDay - dayOf(now)) / day);
