import { expect, test } from 'vite-plus/test';
import { emailCount, emailPath, formatSent } from './brands';

test('counts public emails in words', () => {
	expect(emailCount(0)).toBe('No public emails yet');
	expect(emailCount(1)).toBe('1 public email');
	expect(emailCount(4)).toBe('4 public emails');
});

test('dates read the same on the server and in the browser', () => {
	expect(formatSent(Date.UTC(2026, 9, 8, 23, 30))).toBe('Oct 8, 2026');
});

test('an email’s own address', () => {
	expect(emailPath('alder-oak', 'abc')).toBe('/brands/alder-oak/abc');
});
