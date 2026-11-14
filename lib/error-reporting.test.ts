import type { ErrorEvent } from '@sentry/nextjs';
import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vite-plus/test';
import { dropExpectedErrors, sentryOptions } from './error-reporting';

const event: ErrorEvent = { type: undefined };

describe('dropExpectedErrors', () => {
	test('drops a refusal the app explains on screen', () => {
		const refusal = new ConvexError({ code: 'RATE_LIMITED' });
		expect(dropExpectedErrors(event, { originalException: refusal })).toBeNull();
	});

	test('keeps an unexpected error', () => {
		const failure = new Error('[Request ID: 1] Server Error');
		expect(dropExpectedErrors(event, { originalException: failure })).toBe(event);
	});

	test('keeps an event with no original error', () => {
		expect(dropExpectedErrors(event, {})).toBe(event);
	});
});

describe('sentryOptions', () => {
	test('leaves tracing off: a sample rate of 0 would still turn it on', () => {
		expect(sentryOptions).not.toHaveProperty('tracesSampleRate');
		expect(sentryOptions).not.toHaveProperty('tracesSampler');
	});

	test('sends no user details, cookies, headers, bodies or query strings', () => {
		expect(sentryOptions.dataCollection).toMatchObject({
			userInfo: false,
			cookies: false,
			httpHeaders: false,
			httpBodies: [],
			urlQueryParams: false,
			stackFrameVariables: false
		});
	});
});
