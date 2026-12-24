import { ConvexError } from 'convex/values';
import { afterEach, expect, test } from 'vite-plus/test';
import { morningAfter } from '@/components/studio/plan/plan-stop';
import { monthOf, nextMonth, planFor, tooSmallFor } from '@/convex/lib/plans';
import { limitReached, planLimitOf, startLabel, whyTooSmall } from './plans';

// Plans' limits (issue 78): months, which plan fits, and the words for each.

const zone = process.env.TZ;
afterEach(() => {
	if (zone === undefined) delete process.env.TZ;
	else process.env.TZ = zone;
});

const november = Date.UTC(2026, 10, 1);
const december = Date.UTC(2026, 11, 1);
const january = Date.UTC(2027, 0, 1);

test('months are UTC, over the end of a year', () => {
	expect(monthOf(january - 1)).toBe(december);
	expect(monthOf(january)).toBe(january);
	expect(nextMonth(december)).toBe(january);
	expect(startLabel(january)).toBe('January 1');
});

test('waiting is for a morning that counts in the next month, wherever the reader is', () => {
	const times = Object.fromEntries(
		['America/Los_Angeles', 'UTC', 'Asia/Tokyo', 'Pacific/Auckland'].map((timeZone) => {
			process.env.TZ = timeZone;
			const at = morningAfter(december);
			expect(monthOf(at)).toBe(january);
			return [timeZone, new Date(at).toString().slice(4, 21)];
		})
	);
	expect(times).toEqual({
		'America/Los_Angeles': 'Jan 01 2027 09:00',
		UTC: 'Jan 01 2027 09:00',
		'Asia/Tokyo': 'Jan 01 2027 09:00',
		// Nine there on the 1st is still December in UTC.
		'Pacific/Auckland': 'Jan 02 2027 09:00'
	});
});

test('a larger plan is offered only when one holds it', () => {
	expect(planFor('starter', 'followers', 1240)).toBe('studio');
	expect(planFor('starter', 'followers', 26_000)).toBe('brand');
	expect(planFor('brand', 'sends', 41)).toBeUndefined();
	expect(planFor('studio', 'followers', 100_001)).toBeUndefined();
});

test('exactly what a plan holds still fits it', () => {
	const held = { followers: 25_000, seats: 5, scheduled: 12 };
	expect(tooSmallFor('studio', held)).toEqual([]);
	const kinds = tooSmallFor('starter', held);
	expect(whyTooSmall(kinds, held)).toBe(
		'You have 25,000 followers, 12 sends scheduled for one month, and 5 seats in use.'
	);
});

test('what ran out is said with its numbers', () => {
	const data = { code: 'PLAN_LIMIT', plan: 'studio' } as const;
	expect(limitReached({ ...data, kind: 'sends', limit: 12, used: 12, month: november })).toBe(
		'You’ve used all 12 sends for November'
	);
	expect(limitReached({ ...data, kind: 'followers', limit: 25_000, used: 26_120 })).toBe(
		'You have 26,120 followers, and Studio covers 25,000'
	);
	expect(limitReached({ ...data, kind: 'seats', limit: 5, used: 5 })).toBe(
		'All 5 seats on Studio are taken, counting invites waiting'
	);
	expect(limitReached({ ...data, plan: 'starter', kind: 'seats', limit: 1, used: 1 })).toBe(
		'Starter has one seat, the owner’s'
	);
});

test('only a plan limit is read as one', () => {
	expect(planLimitOf(new ConvexError({ code: 'RATE_LIMITED', limit: 10 }))).toBeNull();
	expect(planLimitOf(new Error('PLAN_LIMIT'))).toBeNull();
	expect(planLimitOf(new ConvexError({ code: 'PLAN_LIMIT', kind: 'seats' }))).toMatchObject({
		kind: 'seats'
	});
});
