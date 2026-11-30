// The bridge's schema (ADR-004, "The bridge"; threat model T6): exactly three frame messages and
// one app message, and nothing that is almost one of them.
import { describe, expect, test } from 'vite-plus/test';
import {
	isNavigableUrl,
	maxFrameHeight,
	parseAppMessage,
	parseFrameMessage,
	parsePreviewMessage,
	rateLimiter,
	wire
} from './bridge';

describe('parseFrameMessage', () => {
	test.each([
		[{ type: 'height', height: 320 }],
		[{ type: 'height', height: 0 }],
		[{ type: 'height', height: maxFrameHeight }],
		[{ type: 'navigate', url: 'https://alder-oak.example/sale?x=1' }],
		[{ type: 'engagement', event: 'slide-viewed' }]
	] as const)('%o is accepted', (message) => {
		expect(parseFrameMessage(wire(message))).toEqual(message);
	});

	test.each([
		['no mark', { type: 'height', height: 1 }],
		['the wrong mark', { type: 'height', height: 1, unicorn: true }],
		['an unknown type', { type: 'resize', height: 1, unicorn: 1 }],
		['an extra field', { type: 'height', height: 1, unicorn: 1, source: 'x' }],
		['a missing field', { type: 'navigate', unicorn: 1 }],
		['a fractional height', { type: 'height', height: 1.5, unicorn: 1 }],
		['a negative height', { type: 'height', height: -1, unicorn: 1 }],
		['a height past the limit', { type: 'height', height: maxFrameHeight + 1, unicorn: 1 }],
		['a height as text', { type: 'height', height: '100', unicorn: 1 }],
		['an http: URL', { type: 'navigate', url: 'http://example.com', unicorn: 1 }],
		['a javascript: URL', { type: 'navigate', url: 'javascript:alert(1)', unicorn: 1 }],
		['a relative URL', { type: 'navigate', url: '/inbox', unicorn: 1 }],
		['credentials in a URL', { type: 'navigate', url: 'https://u:p@example.com', unicorn: 1 }],
		['an event with free text', { type: 'engagement', event: 'Clicked slide 3!', unicorn: 1 }],
		['an event with an id', { type: 'engagement', event: { id: 42 }, unicorn: 1 }],
		['a list', [{ type: 'height', height: 1, unicorn: 1 }]],
		['text', 'height:1'],
		['nothing', null]
	])('%s is dropped', (_, message) => {
		expect(parseFrameMessage(message)).toBeNull();
	});

	test('an overlong URL is dropped', () => {
		const url = `https://example.com/${'a'.repeat(2_000)}`;
		expect(parseFrameMessage(wire({ type: 'navigate', url }))).toBeNull();
	});

	test('only plain data is accepted: not a class, a Date or a Map with the right keys', () => {
		class Height {
			type = 'height';
			height = 1;
			unicorn = 1;
		}
		expect(parseFrameMessage(new Height())).toBeNull();
		expect(
			parseFrameMessage(Object.assign(new Date(), wire({ type: 'height', height: 1 })))
		).toBeNull();
		expect(
			parseFrameMessage(Object.assign(Object.create(null), wire({ type: 'height', height: 1 })))
		).toEqual({ type: 'height', height: 1 });
	});
});

describe('parseAppMessage', () => {
	const environment = {
		type: 'environment',
		theme: 'dark',
		reducedMotion: true,
		width: 600
	} as const;

	test('the environment is accepted', () => {
		expect(parseAppMessage(wire(environment))).toEqual(environment);
	});

	test.each([
		{ ...environment, theme: 'blue' },
		{ ...environment, width: -1 },
		{ ...environment, width: 1.5 },
		{ ...environment, reducedMotion: 'yes' },
		{ ...environment, user: 'id' },
		{ ...environment, type: 'height' }
	])('%o is dropped', (message) => {
		expect(parseAppMessage(wire(message as never))).toBeNull();
	});
});

describe('isNavigableUrl', () => {
	test('only absolute https: with a host and no credentials', () => {
		expect(isNavigableUrl('https://example.com')).toBe(true);
		expect(isNavigableUrl('https:example.com')).toBe(true);
		expect(isNavigableUrl('data:text/html,hi')).toBe(false);
		expect(isNavigableUrl('https://:pw@example.com')).toBe(false);
		expect(isNavigableUrl(42)).toBe(false);
	});
});

describe('rateLimiter', () => {
	test('allows the limit within the window, then drops until the window moves on', () => {
		const allow = rateLimiter(2, 1_000);
		expect([allow(0), allow(10), allow(20)]).toEqual([true, true, false]);
		expect(allow(999)).toBe(false);
		expect(allow(1_000)).toBe(true);
	});
});

describe('parsePreviewMessage (issue 77)', () => {
	test.each([
		[{ type: 'select', slot: 0 }],
		[{ type: 'select', slot: 19 }],
		[{ type: 'status', state: 'mounted', mounted: 2, failed: 1 }],
		[{ type: 'status', state: 'refused' }]
	])('%j is accepted', (message) => {
		expect(parsePreviewMessage(wire(message as never))).toEqual(message);
	});

	test.each([
		[{ type: 'select', slot: 20 }],
		[{ type: 'select', slot: -1 }],
		[{ type: 'select', slot: 1.5 }],
		[{ type: 'select', slot: '1' }],
		[{ type: 'select', slot: 1, name: 'countdown' }],
		[{ type: 'status', state: 'mounted', mounted: 21, failed: 0 }],
		[{ type: 'status', state: 'mounted', mounted: 1 }],
		[{ type: 'status', state: 'refused', reason: 'Sign in again' }],
		[{ type: 'status', state: 'done' }]
	])('%j is dropped', (message) => {
		expect(parsePreviewMessage(wire(message as never))).toBeNull();
	});

	test('needs the bridge mark, and is never a reader’s message', () => {
		expect(parsePreviewMessage({ type: 'select', slot: 0 })).toBeNull();
		expect(parseFrameMessage(wire({ type: 'select', slot: 0 }))).toBeNull();
		expect(parseFrameMessage(wire({ type: 'status', state: 'refused' }))).toBeNull();
	});
});
