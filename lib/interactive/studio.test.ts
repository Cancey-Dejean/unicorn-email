import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vite-plus/test';
import type { PropSchema } from '@/convex/lib/interactive/props';
import { registry } from './registry';
import {
	fieldLabel,
	findProblems,
	moveItem,
	parsePropProblem,
	removeSlot,
	slotCount,
	slotIndexAt,
	slotRanges,
	staticFromInteractive,
	type InteractiveDraft
} from './studio';
import { studioDocs } from './studio-docs';

const html =
	'<h1>Winter</h1>\n<unicorn-slot></unicorn-slot>\n<p>Made in Vermont.</p>\n<unicorn-slot></unicorn-slot>\n';

describe('moveItem', () => {
	test('moves one either way, keeping the others in order', () => {
		expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
		expect(moveItem(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
	});

	test('leaves the list it was given, and one with no such item, alone', () => {
		const list = ['a', 'b'];
		moveItem(list, 0, 1);
		expect(list).toEqual(['a', 'b']);
		expect(moveItem(list, 5, 0)).toEqual(['a', 'b']);
	});
});

describe('slots', () => {
	test('are found in order, skipping ones in comments', () => {
		const withComment = `<!-- <unicorn-slot></unicorn-slot> -->${html}`;
		expect(slotRanges(withComment)).toHaveLength(2);
		expect(slotCount(withComment)).toBe(2);
		const [first] = slotRanges(html);
		expect(html.slice(first!.from, first!.to)).toBe('<unicorn-slot></unicorn-slot>');
	});

	test('a slot written at an offset takes the index after the slots before it', () => {
		expect(slotIndexAt(html, 0)).toBe(0);
		expect(slotIndexAt(html, html.indexOf('<p>'))).toBe(1);
		expect(slotIndexAt(html, html.length)).toBe(2);
	});

	test('removing one takes its line break with it', () => {
		expect(removeSlot(html, 0)).toBe(
			'<h1>Winter</h1>\n<p>Made in Vermont.</p>\n<unicorn-slot></unicorn-slot>\n'
		);
		expect(removeSlot(html, 5)).toBe(html);
	});

	test('a first static version marks each slot for its text', () => {
		expect(staticFromInteractive(html)).toBe(
			'<h1>Winter</h1>\n<!-- Component 1: write it here as text -->\n<p>Made in Vermont.</p>\n<!-- Component 2: write it here as text -->\n'
		);
	});
});

describe('problems', () => {
	const countdown = {
		name: 'countdown',
		version: '1.0.0',
		props: { endsAt: '2026-12-31T23:59:00-05:00', label: 'Sale ends in', endedText: 'Ended.' }
	};
	const accordion = {
		name: 'accordion',
		version: '1.0.0',
		props: {
			items: [
				{ title: 'One', body: 'A' },
				{ title: '', body: 'B' }
			]
		}
	};
	const assets = { origin: 'https://site.test' };
	const draft = (interactive: Partial<InteractiveDraft>) => ({
		html,
		assets,
		interactive: { manifest: [countdown, accordion], fallbackHtml: '<p>Static</p>', ...interactive }
	});
	const now = Date.parse('2026-11-30T12:00:00Z');

	test('a prop that fails its schema is blocking and names its field', () => {
		const problems = findProblems(draft({}), registry, now);
		expect(problems).toEqual([
			expect.objectContaining({
				level: 'blocking',
				component: 1,
				field: 'items.1.title',
				title: 'Question 2 can’t be empty'
			})
		]);
	});

	test('a missing static version, mismatched slots and an ended countdown are listed, blocking first', () => {
		const problems = findProblems(
			{
				html: '<unicorn-slot></unicorn-slot>',
				interactive: {
					manifest: [
						{ ...countdown, props: { ...countdown.props, endsAt: '2026-01-01T00:00:00Z' } }
					],
					fallbackHtml: ' '
				},
				assets
			},
			registry,
			now
		);
		expect(problems.map((p) => [p.id, p.level])).toEqual([
			['static', 'blocking'],
			['ended-0', 'warning']
		]);
		expect(findProblems(draft({ manifest: [countdown] }), registry, now)[0]).toMatchObject({
			id: 'slots'
		});
	});

	test('an unknown or withdrawn component is blocking', () => {
		const withdrawn = registry.map((e) =>
			e.name === 'countdown'
				? { ...e, withdrawn: { on: '2026-12-01', reason: 'It miscounted.' } }
				: e
		);
		const fixed = {
			...accordion,
			props: {
				items: [
					{ title: 'One', body: 'A' },
					{ title: 'Two', body: 'B' }
				]
			}
		};
		const problems = findProblems(draft({ manifest: [countdown, fixed] }), withdrawn, now);
		expect(problems.map((p) => p.id)).toEqual(['withdrawn-0']);
		expect(
			findProblems(draft({ manifest: [{ ...countdown, version: '9.0.0' }, fixed] }), registry, now)
		).toMatchObject([{ id: 'missing-0', component: 0 }]);
	});

	test('an empty link or image says so', () => {
		const carousel = {
			name: 'carousel',
			version: '1.0.0',
			props: {
				label: 'Cards',
				slides: [
					{ image: '', alt: 'A', title: 'One' },
					{ image: 'https://site.test/assets/b', alt: 'B', title: 'Two' }
				]
			}
		};
		expect(
			findProblems(draft({ manifest: [carousel, countdown] }), registry, now)[0]
		).toMatchObject({ field: 'slides.0.image', title: 'Image 1 can’t be empty' });
	});

	test('an image on another site, or one deleted, is blocking and says what to do', () => {
		const carousel = (...images: string[]) => ({
			name: 'carousel',
			version: '1.0.0',
			props: {
				label: 'Cards',
				slides: images.map((image, n) => ({ image, alt: 'A', title: `Card ${n}` }))
			}
		});
		const found = (placed: ReturnType<typeof carousel>, ids?: ReadonlySet<string>) =>
			findProblems(
				{ ...draft({ manifest: [placed, countdown] }), assets: { ...assets, ids } },
				registry,
				now
			).map((p) => [p.level, p.field, p.title]);
		const mine = 'https://site.test/assets/mine';
		expect(found(carousel('https://placehold.co/600x400', mine))).toEqual([
			['blocking', 'slides.0.image', 'Image 1 is on another site']
		]);
		// Not fooled by another site's address that starts the same.
		expect(found(carousel('https://site.test.evil.example/assets/x', mine))).toHaveLength(1);
		expect(found(carousel('data:image/png;base64,AAAA', mine), new Set(['mine']))).toEqual([]);
		expect(found(carousel('https://site.test/assets/gone', mine), new Set(['mine']))).toEqual([
			['blocking', 'slides.0.image', 'Image 1 was deleted or isn’t yours']
		]);
	});

	test('a quiz whose answers don’t line up with its results, or an image without alt, warns', () => {
		const result = { title: 'R', text: 'T', link: 'https://example.com', linkText: 'See it' };
		const quiz = (answers: string[][], results: object[]) => ({
			name: 'quiz',
			version: '1.0.0',
			props: {
				title: 'Which?',
				questions: answers.map((a) => ({ text: 'Q', answers: a })),
				results
			}
		});
		const found = (component: ReturnType<typeof quiz>) =>
			findProblems(draft({ manifest: [component, countdown] }), registry, now);
		expect(found(quiz([['a', 'b']], [result, result]))).toEqual([]);
		const problems = found(
			quiz(
				[
					['a', 'b'],
					['a', 'b', 'c', 'd']
				],
				[result, { ...result, image: 'https://site.test/assets/a' }, result]
			)
		);
		expect(problems.map((p) => [p.level, p.field, p.title])).toEqual([
			['warning', 'questions.0.answers', 'Question 1 has 2 answers for 3 results'],
			['warning', 'questions.1.answers', 'Question 2 has 4 answers for 3 results'],
			['warning', 'results.1.alt', 'Result 2’s image has no alt text']
		]);
	});

	test('prop problems parse into a field and a message', () => {
		expect(parsePropProblem('props.items[2].title is required')).toEqual({
			field: 'items.2.title',
			message: 'is required'
		});
		expect(parsePropProblem('props must be a set of fields')).toEqual({
			field: '',
			message: 'must be a set of fields'
		});
		expect(fieldLabel('accordion', 'items.2.title')).toBe('Question 3');
		expect(fieldLabel('countdown', 'endsAt')).toBe('Ends at');
		expect(fieldLabel('accordion', 'items.0')).toBe('Question 1');
	});
});

describe('studio docs', () => {
	/** Every field path in `schema`, list items unnumbered: `items`, `items.title`… */
	function paths(schema: PropSchema, prefix = ''): string[] {
		if (schema.type === 'list') return paths(schema.items, prefix);
		if (schema.type !== 'object') return [];
		return Object.entries(schema.fields).flatMap(([key, field]) => {
			const path = prefix ? `${prefix}.${key}` : key;
			return [path, ...paths(field, path)];
		});
	}

	test.each(registry.map((entry) => [entry.name, entry] as const))(
		'%s has docs that match its schema and its code',
		(name, entry) => {
			const docs = studioDocs[name];
			expect(docs, `studio-docs.ts needs an entry for ${name}`).toBeDefined();
			const known = new Set(paths(entry.props));
			for (const path of Object.keys(docs!.fields)) expect(known).toContain(path);
			const code = readFileSync(new URL(`runtime/${name}.ts`, import.meta.url), 'utf8');
			for (const { name: property } of docs!.properties) expect(code).toContain(property);
			for (const { name: part } of docs!.parts)
				expect(code).toMatch(new RegExp(`'${part}( final)?'`));
			for (const { name: event } of docs!.events) expect(entry.engagement).toContain(event);
		}
	);
});
