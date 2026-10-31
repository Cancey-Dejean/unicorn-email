import { expect, test } from 'vite-plus/test';
import { emailCount } from './brands';

test('counts public emails in words', () => {
	expect(emailCount(0)).toBe('No public emails yet');
	expect(emailCount(1)).toBe('1 public email');
	expect(emailCount(4)).toBe('4 public emails');
});
