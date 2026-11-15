import { expect, test } from 'vite-plus/test';
import { verifiedRecently } from './reverification';

test('a factor verified within 10 minutes counts; anything else doesn’t', () => {
	expect(verifiedRecently([0, -1])).toBe(true);
	expect(verifiedRecently([10, -1])).toBe(true);
	expect(verifiedRecently([30, 2])).toBe(true);
	expect(verifiedRecently([11, -1])).toBe(false);
	expect(verifiedRecently([-1, -1])).toBe(false);
	expect(verifiedRecently(undefined)).toBe(false);
	expect(verifiedRecently([1])).toBe(false);
	expect(verifiedRecently(['0', '0'])).toBe(false);
});
