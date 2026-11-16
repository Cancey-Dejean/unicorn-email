import { expect, test } from 'vite-plus/test';
import { followButtonCode, followPath } from './follow-links';

test('the follow path keeps a slug as it is, and encodes anything odd', () => {
	expect(followPath('alder-oak')).toBe('/f/alder-oak');
	expect(followPath('a b')).toBe('/f/a%20b');
});

test('the button is one plain link, with the name and link escaped', () => {
	const code = followButtonCode('https://unicornemail.com/f/alder-oak', 'Alder & Oak');
	expect(code).toMatch(
		/^<a href="https:\/\/unicornemail\.com\/f\/alder-oak" style="[^"]+">Follow Alder &amp; Oak<\/a>$/
	);
	expect(code).not.toContain('<script');
	const hostile = followButtonCode('https://x.test/f/a"b', '<img src=x onerror=alert(1)>');
	expect(hostile).not.toContain('<img');
	expect(hostile).toContain('&lt;img src=x onerror=alert(1)&gt;');
	expect(hostile).toContain('href="https://x.test/f/a&quot;b"');
});
