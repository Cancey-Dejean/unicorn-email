import { expect, test } from 'vite-plus/test';
import { authHref } from './auth-links';

test('comes back to the page it was opened from', () => {
	expect(authHref('sign-in', '/brands/alder-oak')).toBe(
		'/sign-in?redirect_url=%2Fbrands%2Falder-oak'
	);
	expect(authHref('sign-up', '/brands')).toBe('/sign-up?redirect_url=%2Fbrands');
});

test('keeps only paths on this site', () => {
	expect(authHref('sign-in', 'https://example.com')).toBe('/sign-in');
	expect(authHref('sign-in', '//example.com/x')).toBe('/sign-in');
});
