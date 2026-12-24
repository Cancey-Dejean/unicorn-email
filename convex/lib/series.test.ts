import { describe, expect, test } from 'vite-plus/test';
import { isDay, isTime, momentOf, nthDay, turnOf } from './series';

const newYork = 'America/New_York';
const iso = (at: number) => new Date(at).toISOString();

describe('a series’ dates', () => {
	test('come every week, every two weeks or every month', () => {
		expect(nthDay('2026-10-15', 'week', 3)).toBe('2026-11-05');
		expect(nthDay('2026-10-15', 'fortnight', 2)).toBe('2026-11-12');
		expect(nthDay('2026-10-15', 'month', 3)).toBe('2027-01-15');
	});

	test('on the 31st use a shorter month’s last day, then go back to the 31st', () => {
		expect([1, 2, 3].map((n) => nthDay('2027-01-31', 'month', n))).toEqual([
			'2027-02-28',
			'2027-03-31',
			'2027-04-30'
		]);
		expect(nthDay('2027-12-31', 'month', 2)).toBe('2028-02-29');
	});

	test('keep their local time when the clocks change', () => {
		// The clocks go back on November 1, 2026 and forward on March 14, 2027.
		expect(iso(momentOf('2026-10-31', '09:00', newYork))).toBe('2026-10-31T13:00:00.000Z');
		expect(iso(momentOf('2026-11-01', '09:00', newYork))).toBe('2026-11-01T14:00:00.000Z');
		expect(iso(momentOf('2026-11-02', '09:00', newYork))).toBe('2026-11-02T14:00:00.000Z');
		expect(iso(momentOf('2027-03-14', '09:00', newYork))).toBe('2027-03-14T13:00:00.000Z');
	});

	test('a time the clocks skip is the hour after, and one they repeat is the first', () => {
		expect(iso(momentOf('2027-03-14', '02:30', newYork))).toBe('2027-03-14T07:30:00.000Z');
		expect(iso(momentOf('2026-11-01', '01:30', newYork))).toBe('2026-11-01T05:30:00.000Z');
	});

	test('work far from UTC and off the hour', () => {
		expect(iso(momentOf('2026-10-15', '00:15', 'Pacific/Kiritimati'))).toBe(
			'2026-10-14T10:15:00.000Z'
		);
		expect(iso(momentOf('2026-10-15', '09:00', 'Asia/Kolkata'))).toBe('2026-10-15T03:30:00.000Z');
	});

	test('have their draft made some days before, at the same time', () => {
		const turn = turnOf(
			{ rhythm: 'week', first: '2026-10-26', time: '09:00', timeZone: newYork, lead: 3 },
			1
		);
		expect(turn).toMatchObject({ day: '2026-11-02', draftDay: '2026-10-30' });
		expect(iso(turn.at)).toBe('2026-11-02T14:00:00.000Z');
		expect(iso(turn.draftAt)).toBe('2026-10-30T13:00:00.000Z');
	});

	test('must be real days and times', () => {
		expect(['2026-10-15', '2028-02-29'].every(isDay)).toBe(true);
		expect(['2026-02-30', '2026-13-01', '15/10/2026', ''].some(isDay)).toBe(false);
		expect(['00:00', '23:59'].every(isTime)).toBe(true);
		expect(['24:00', '9:00', '12:60', ''].some(isTime)).toBe(false);
	});
});
