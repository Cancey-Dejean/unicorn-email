import { ConvexError } from 'convex/values';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { rateLimitRefusal } from './rate-limits';

beforeEach(() => {
	vi.useFakeTimers();
	vi.setSystemTime(new Date(2026, 10, 1, 9, 0));
});
afterEach(() => {
	vi.useRealTimers();
});

const refused = (action: string, limit: number) =>
	new ConvexError({
		code: 'RATE_LIMITED',
		action,
		limit,
		retryAt: new Date(2026, 10, 1, 15, 40).getTime()
	});

describe('rateLimitRefusal', () => {
	test('says what was limited and when it is allowed again', () => {
		expect(rateLimitRefusal(refused('follow', 60))).toBe(
			'You’ve followed 60 publishers in the last hour. You can follow another today at 3:40 PM.'
		);
		expect(rateLimitRefusal(refused('compile', 100))).toBe(
			'Your publisher has compiled Tailwind 100 times in the last hour. You can try again today at 3:40 PM.'
		);
	});

	test('is null for anything else', () => {
		expect(rateLimitRefusal(new Error('offline'))).toBeNull();
		expect(rateLimitRefusal(new ConvexError({ code: 'NOT_FOUND' }))).toBeNull();
		// Publishing's own limits carry no action, and autosaves have no message of their own.
		expect(
			rateLimitRefusal(new ConvexError({ code: 'RATE_LIMITED', limit: 10, retryAt: 1 }))
		).toBeNull();
		expect(rateLimitRefusal(refused('autosave', 1200))).toBeNull();
	});
});
