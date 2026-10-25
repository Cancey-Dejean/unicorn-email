import { describe, expect, test } from 'vite-plus/test';
import { maxSourceLength } from '@/convex/lib/templateLimits';
import { sources } from '@/designs/mock/promotions/sources.generated';
import {
	cssProblems,
	cssStructureError,
	formatSource,
	htmlProblems,
	lineOf,
	saveBlocker
} from './template-source';

describe('CSS structure', () => {
	test('a block never closed names the line of its “{”', () => {
		const css = 'a { color: red; }\n\n.card {\n\tpadding: 1rem;\n';
		expect(cssStructureError(css)).toMatchObject({
			severity: 'error',
			from: css.indexOf('.card {') + 6,
			message: 'The “{” on line 3 is never closed.'
		});
	});

	test('a stray “}”, an open comment and an open string are errors', () => {
		expect(cssStructureError('a{}\n}')?.message).toBe('The “}” on line 2 has no block to close.');
		expect(cssStructureError('a{} /* note')?.message).toBe(
			'A comment opened on line 1 is never closed.'
		);
		expect(cssStructureError('a{content:"x}')?.message).toBe(
			'A string opened on line 1 is never closed.'
		);
	});

	test('braces in strings, comments and escapes do not count', () => {
		expect(cssStructureError('a::before{content:"{"} /* } */ .w-\\{x\\}{color:red}')).toBeNull();
	});

	test('every reviewed promotion stylesheet is clean, with nesting and escapes', () => {
		for (const { html, css } of Object.values(sources)) {
			expect(cssProblems(css)).toEqual([]);
			expect(htmlProblems(html)).toEqual([]);
		}
	});
});

test('HTML problems are warnings: a close tag with nothing open', () => {
	const html = '<p>Hello</span>';
	expect(htmlProblems(html)).toEqual([
		{
			severity: 'warning',
			from: 8,
			to: 15,
			message: '</span> doesn’t close an open element.'
		}
	]);
	// HTML problems never stop a save.
	expect(saveBlocker(html, '')).toBeNull();
});

describe('save blockers', () => {
	test('a CSS structural error stops the save and says why', () => {
		expect(saveBlocker('<p>Hi</p>', 'a {')).toEqual({
			language: 'css',
			title: 'Not saved: the CSS has an error',
			description:
				'The “{” on line 1 is never closed. Your last saved version is safe; fix this and saving resumes.'
		});
	});

	test('oversized source stops the save with the limit', () => {
		const blocker = saveBlocker('x'.repeat(maxSourceLength + 1), '');
		expect(blocker?.language).toBe('html');
		expect(blocker?.description).toContain('200,001 characters; the limit is 200,000');
	});
});

describe('formatting', () => {
	test('formats HTML and CSS with tabs', async () => {
		expect(await formatSource('html', '<div><p>Hi</p></div>')).toBe('<div><p>Hi</p></div>\n');
		expect(await formatSource('css', 'a{color:red;margin:0}')).toBe(
			'a {\n\tcolor: red;\n\tmargin: 0;\n}\n'
		);
	});

	test('source it cannot parse is refused, not mangled', async () => {
		await expect(formatSource('css', 'a {')).rejects.toThrow();
	});
});

test('lineOf counts from 1', () => {
	expect(lineOf('a\nb\nc', 0)).toBe(1);
	expect(lineOf('a\nb\nc', 4)).toBe(3);
});
