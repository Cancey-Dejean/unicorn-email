import { expect, test } from 'vite-plus/test';
import { redactNote } from './redact';

test('takes out email addresses and long numbers, and leaves the rest', () => {
	expect(redactNote('Copies another shop')).toBe('Copies another shop');
	expect(redactNote('Reported by jo.lee+x@example.co.uk, twice')).toBe(
		'Reported by [redacted], twice'
	);
	expect(redactNote('Call +1 (555) 010-9999 today')).toBe('Call [redacted] today');
	expect(redactNote('Card 4242 4242 4242 4242 used')).toBe('Card [redacted] used');
	expect(redactNote('20% off, 3 times in 2026')).toBe('20% off, 3 times in 2026');
});
