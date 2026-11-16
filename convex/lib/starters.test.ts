import { describe, expect, test } from 'vite-plus/test';
import { prepublishChecks } from './checks';
import { sanitizePromotion } from './sanitize';
import { starterGoals, starters } from './starters';
import { maxSourceLength } from './templateLimits';

// Issue 70's acceptance: gallery templates pass the sanitizer and the prepublish checks.

describe.each(starters.map((s) => [s.name, s] as const))('the %s starter', (_, starter) => {
	test('passes the sanitizer with nothing removed', () => {
		const result = sanitizePromotion({ html: starter.html, css: starter.css });
		expect(result.ok).toBe(true);
		expect(result.ok && result.removed).toEqual([]);
	});

	test('passes every prepublish check', () => {
		const checks = prepublishChecks({
			html: starter.html,
			css: starter.css,
			compiledCss: null,
			tailwindProblems: [],
			assets: { origin: 'https://example.convex.site', ids: new Set() }
		});
		expect(checks.filter((c) => c.level !== 'pass').map((c) => c.title)).toEqual([]);
	});

	test('fits a template', () => {
		expect(starter.html.length).toBeLessThan(maxSourceLength);
		expect(starter.css.length).toBeLessThan(maxSourceLength);
	});
});

test('starters have unique IDs and known goals', () => {
	expect(new Set(starters.map((s) => s.id)).size).toBe(starters.length);
	for (const s of starters) expect(starterGoals).toContain(s.goal);
});
