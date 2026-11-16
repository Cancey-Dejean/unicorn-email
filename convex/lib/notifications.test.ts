import { describe, expect, test } from 'vite-plus/test';
import { digestDue, digestSince, isTimeZone, localTime } from './notifications';

// Monday 2026-11-16, 08:30 in New York (13:30 UTC).
const mondayNy8 = Date.UTC(2026, 10, 16, 13, 30);
const hour = 60 * 60 * 1000;
const ny = { digest: true, frequency: 'daily' as const, timeZone: 'America/New_York' };

describe('digest timing', () => {
	test('reads the local hour and weekday', () => {
		expect(localTime(mondayNy8, 'America/New_York')).toEqual({ hour: 8, weekday: 'Mon' });
		expect(localTime(mondayNy8, 'Asia/Tokyo')).toEqual({ hour: 22, weekday: 'Mon' });
	});

	test('a daily digest is due at 8am local, once', () => {
		expect(digestDue(ny, mondayNy8)).toBe(true);
		expect(digestDue(ny, mondayNy8 + hour)).toBe(false);
		expect(digestDue({ ...ny, digestSentAt: mondayNy8 }, mondayNy8 + 10 * 60 * 1000)).toBe(false);
		expect(digestDue({ ...ny, digestSentAt: mondayNy8 - 24 * hour }, mondayNy8)).toBe(true);
		// A run a few minutes early the next day still sends.
		expect(digestDue({ ...ny, digestSentAt: mondayNy8 }, mondayNy8 + 23.5 * hour)).toBe(true);
	});

	test('a weekly digest only on Monday', () => {
		const weekly = { ...ny, frequency: 'weekly' as const };
		expect(digestDue(weekly, mondayNy8)).toBe(true);
		expect(digestDue(weekly, mondayNy8 + 24 * hour)).toBe(false);
		expect(digestDue({ ...weekly, digestSentAt: mondayNy8 }, mondayNy8 + 7 * 24 * hour)).toBe(true);
	});

	test('nothing when the digest is off', () => {
		expect(digestDue({ ...ny, digest: false }, mondayNy8)).toBe(false);
	});

	test('the first digest looks one period back', () => {
		expect(digestSince(ny, mondayNy8)).toBe(mondayNy8 - 24 * hour);
		expect(digestSince({ ...ny, digestSentAt: 5 }, mondayNy8)).toBe(5);
	});

	test('time zones are checked', () => {
		expect(isTimeZone('Europe/London')).toBe(true);
		expect(isTimeZone('Not/AZone')).toBe(false);
	});
});
