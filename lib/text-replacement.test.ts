import { describe, expect, test } from 'vite-plus/test';
import { textReplacement } from './text-replacement';

/** `before` with `|` for the cursor, replaced by `after`, with the cursor where it went. */
function replaced(before: string, after: string) {
	const at = before.indexOf('|');
	const text = before.replace('|', '');
	const { changes, move } = textReplacement(text, after);
	const result = text.slice(0, changes.from) + changes.insert + text.slice(changes.to);
	expect(result).toBe(after);
	return `${after.slice(0, move(at))}|${after.slice(move(at))}`;
}

describe('textReplacement', () => {
	test('a cursor stays beside the text it was in', () => {
		expect(replaced('<i></i><p>On|e</p>', '<p>One</p>')).toBe('<p>On|e</p>');
		expect(replaced('<p>On|e</p><i></i>', '<p>One</p>')).toBe('<p>On|e</p>');
		expect(replaced('|<p>One</p>', '<p>One</p><i></i>')).toBe('|<p>One</p><i></i>');
	});

	test('a cursor at the end stays at the end, as after Format', () => {
		expect(replaced('<h1>A</h1><p>B</p>|', '<h1>A</h1>\n<p>B</p>\n')).toBe(
			'<h1>A</h1>\n<p>B</p>\n|'
		);
	});

	test('never outside the new text', () => {
		expect(replaced('something lo|ng', 'x')).toBe('x|');
		expect(replaced('gone|', '')).toBe('|');
		expect(replaced('|', 'new')).toBe('|new');
	});
});
