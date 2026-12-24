// Dates and mock numbers shared by the three recurring options (issue 79). "Today" is fixed so
// the screens always look the same, and dates are worked out in UTC so no time zone shifts them.
import { studioPublisher } from '@/designs/mock/studio';

export const publisher = studioPublisher;
export const audience = publisher.followers;

/** Monday, October 12, 2026. */
export const today = '2026-10-12';

export const rhythms = [
	{ value: 'week', label: 'Every week' },
	{ value: 'fortnight', label: 'Every 2 weeks' },
	{ value: 'month', label: 'Every month' }
] as const;
export type Rhythm = (typeof rhythms)[number]['value'];

export const rhythmLabel = (rhythm: Rhythm) => rhythms.find((r) => r.value === rhythm)!.label;

const parse = (day: string) => new Date(`${day}T00:00:00Z`);
const text = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(day: string, days: number) {
	const date = parse(day);
	date.setUTCDate(date.getUTCDate() + days);
	return text(date);
}

export const weekday = (day: string) => parse(day).getUTCDay();

/** The nth time after the first. A month too short for the date uses its last day. */
export function nthDate(first: string, rhythm: Rhythm, n: number) {
	if (rhythm !== 'month') return addDays(first, n * (rhythm === 'week' ? 7 : 14));
	const start = parse(first);
	const year = start.getUTCFullYear();
	const month = start.getUTCMonth() + n;
	const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
	return text(new Date(Date.UTC(year, month, Math.min(start.getUTCDate(), last))));
}

const long = new Intl.DateTimeFormat('en-US', {
	weekday: 'long',
	month: 'long',
	day: 'numeric',
	timeZone: 'UTC'
});
const short = new Intl.DateTimeFormat('en-US', {
	weekday: 'short',
	month: 'short',
	day: 'numeric',
	timeZone: 'UTC'
});
const clock = new Intl.DateTimeFormat('en-US', {
	hour: 'numeric',
	minute: '2-digit',
	timeZone: 'UTC'
});

export const longDay = (day: string) => long.format(parse(day));
export const shortDay = (day: string) => short.format(parse(day));
export const dayNumber = (day: string) => parse(day).getUTCDate();
export const timeLabel = (time: string) => clock.format(new Date(`${today}T${time}:00Z`));

/** Why a schedule can't start, or null. */
export function problemWith(first: string, time: string) {
	if (!first) return 'Choose the first date.';
	if (!time) return 'Choose a time.';
	return first <= today ? 'The first date has to be after today.' : null;
}
