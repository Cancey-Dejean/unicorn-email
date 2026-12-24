// Series (issue 79, design 35 option 2): when each issue is due, worked out from the first date.
// Days are `yyyy-mm-dd` and times `hh:mm`, as they read in the series' own time zone, so 9:00 AM
// stays 9:00 AM when the clocks change. Client-safe: no server imports.

export const rhythms = [
	{ value: 'week', label: 'Every week' },
	{ value: 'fortnight', label: 'Every 2 weeks' },
	{ value: 'month', label: 'Every month' }
] as const;
export type Rhythm = (typeof rhythms)[number]['value'];

/** How many days before each date its draft may be made: always after the issue before. */
export const leads = [1, 3, 5] as const;
/** Longest series name. Only the team sees it. */
export const maxSeriesName = 60;
/** The most series a publisher has at once. */
export const maxSeries = 10;
/** The most earlier issues the page lists, newest first. */
export const maxEarlier = 10;

export const rhythmLabel = (rhythm: Rhythm) => rhythms.find((r) => r.value === rhythm)!.label;

/** "3 days", "1 day". */
export const leadLabel = (lead: number) => `${lead} ${lead === 1 ? 'day' : 'days'}`;

/** What an issue's draft is called until someone names it. Never used as its subject. */
export const issueTitle = (name: string, issue: number) => `${name}, issue ${issue}`;

const parse = (day: string) => new Date(`${day}T00:00:00Z`);
const text = (date: Date) => date.toISOString().slice(0, 10);

/** Whether `day` is a real date: "2026-02-30" isn't. */
export const isDay = (day: string) =>
	/^\d{4}-\d{2}-\d{2}$/.test(day) &&
	!Number.isNaN(parse(day).getTime()) &&
	text(parse(day)) === day;
export const isTime = (time: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

export function addDays(day: string, days: number) {
	const date = parse(day);
	date.setUTCDate(date.getUTCDate() + days);
	return text(date);
}

/**
 * The date `n` turns after the first. Always counted from the first, so a series on the 31st goes
 * out on the last day of a shorter month and back on the 31st after it.
 */
export function nthDay(first: string, rhythm: Rhythm, n: number) {
	if (rhythm !== 'month') return addDays(first, n * (rhythm === 'week' ? 7 : 14));
	const start = parse(first);
	const year = start.getUTCFullYear();
	const month = start.getUTCMonth() + n;
	const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
	return text(new Date(Date.UTC(year, month, Math.min(start.getUTCDate(), last))));
}

/** How far `timeZone` is ahead of UTC at `at`, in milliseconds. */
function offsetAt(at: number, timeZone: string) {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone,
		hourCycle: 'h23',
		year: 'numeric',
		month: 'numeric',
		day: 'numeric',
		hour: 'numeric',
		minute: 'numeric',
		second: 'numeric'
	}).formatToParts(at);
	const n = (type: string) => Number(parts.find((p) => p.type === type)?.value);
	const local = Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'), n('second'));
	return local - Math.floor(at / 1000) * 1000;
}

/**
 * The moment it is `time` on `day` in `timeZone`. A time the clocks skip is the hour after, and
 * one they repeat is the first of the two.
 */
export function momentOf(day: string, time: string, timeZone: string) {
	const wall = Date.parse(`${day}T${time}:00Z`);
	const before = offsetAt(wall - 24 * 60 * 60_000, timeZone);
	const after = offsetAt(wall + 24 * 60 * 60_000, timeZone);
	// Each offset gives a moment, right only if that offset holds then.
	for (const offset of [before, after]) {
		if (offsetAt(wall - offset, timeZone) === offset) return wall - offset;
	}
	return wall - before;
}

export type Schedule = {
	rhythm: Rhythm;
	first: string;
	time: string;
	timeZone: string;
	lead: number;
};

/** Turn `n` of a schedule: its day and moment, and when its draft is made. */
export function turnOf({ rhythm, first, time, timeZone, lead }: Schedule, n: number) {
	const day = nthDay(first, rhythm, n);
	const draftDay = addDays(day, -lead);
	return {
		day,
		at: momentOf(day, time, timeZone),
		draftDay,
		draftAt: momentOf(draftDay, time, timeZone)
	};
}
