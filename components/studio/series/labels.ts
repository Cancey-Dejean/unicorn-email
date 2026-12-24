// A series' dates in words. Its days and times are in its own time zone, which is named only for
// someone whose clock reads differently.
import { momentOf } from '@/convex/lib/series';

const utc = { timeZone: 'UTC' } as const;
const long = new Intl.DateTimeFormat('en-US', {
	weekday: 'long',
	month: 'long',
	day: 'numeric',
	...utc
});
const short = new Intl.DateTimeFormat('en-US', {
	weekday: 'short',
	month: 'short',
	day: 'numeric',
	...utc
});
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', ...utc });
const midnight = (day: string) => Date.parse(`${day}T00:00:00Z`);

/** "Thursday, October 15". */
export const longDay = (day: string) => long.format(midnight(day));
/** "Thu, Oct 15". */
export const shortDay = (day: string) => short.format(midnight(day));
/** "9:00 AM". */
export const timeLabel = (time: string) => clock.format(Date.parse(`2026-01-01T${time}:00Z`));

/** ", Eastern Time" when the reader's clock differs from `timeZone` at `at`; empty otherwise. */
export function zoneNote(at: number, timeZone: string) {
	const reads = (zone?: string) =>
		new Intl.DateTimeFormat('en-US', {
			timeZone: zone,
			dateStyle: 'short',
			timeStyle: 'short'
		}).format(at);
	if (reads(timeZone) === reads()) return '';
	const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longGeneric' })
		.formatToParts(at)
		.find((part) => part.type === 'timeZoneName')?.value;
	return `, ${name ?? timeZone}`;
}

/** "Thursday, October 15 at 9:00 AM", in the series' own time zone. */
export function momentLabel(at: number, timeZone: string) {
	const part = (options: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat('en-US', { timeZone, ...options }).format(at);
	const day = part({ weekday: 'long', month: 'long', day: 'numeric' });
	return `${day} at ${part({ hour: 'numeric', minute: '2-digit' })}${zoneNote(at, timeZone)}`;
}

/** The time a series goes out, "9:00 AM", with its zone when that reads differently here. */
export const seriesTime = (series: { day: string; time: string; timeZone: string }) =>
	`${timeLabel(series.time)}${zoneNote(momentOf(series.day, series.time, series.timeZone), series.timeZone)}`;
