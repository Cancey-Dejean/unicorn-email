// Prop schemas (ADR-004; threat model T2 and T8): a component's props must be plain, bounded data.
import { describe, expect, test } from 'vite-plus/test';
import { sanitizeFragment } from '../sanitize/html';
import { schemaProblems, validateProps, type ObjectSchema } from './props';

const richText = (html: string) => sanitizeFragment(html).html;

const slides: ObjectSchema = {
	type: 'object',
	fields: {
		heading: { type: 'text', maxLength: 80, minLength: 1 },
		body: { type: 'richText', maxLength: 500 },
		interval: { type: 'number', min: 2, max: 30, integer: true },
		autoplay: { type: 'boolean' },
		align: { type: 'enum', values: ['start', 'center'] },
		slides: {
			type: 'list',
			maxItems: 3,
			minItems: 1,
			items: {
				type: 'object',
				fields: { image: { type: 'image' }, link: { type: 'link' } },
				optional: ['link']
			}
		}
	},
	optional: ['body']
};

const good = {
	heading: 'Oak tables',
	interval: 5,
	autoplay: false,
	align: 'center',
	slides: [{ image: 'https://site.convex.site/assets/abc' }]
};

const problems = (value: unknown, schema: ObjectSchema = slides) => {
	const result = validateProps(schema, value, richText);
	return result.ok ? [] : result.problems;
};

describe('validateProps', () => {
	test('props within the schema pass, rebuilt from it', () => {
		expect(validateProps(slides, good, richText)).toEqual({ ok: true, value: good });
	});

	test('rich text is stored sanitized, never as given', () => {
		const result = validateProps(
			slides,
			{ ...good, body: '<p onclick="x()">Hi</p><script>alert(1)</script>' },
			richText
		);
		expect(result).toMatchObject({ ok: true, value: { body: '<p>Hi</p>' } });
	});

	test('extra fields are refused, not dropped, so the designer is told', () => {
		expect(problems({ ...good, html: '<img src=x onerror=alert(1)>' })).toEqual([
			'props.html isn’t a field'
		]);
		expect(problems({ ...good, slides: [{ image: good.slides[0].image, x: 1 }] })).toEqual([
			'props.slides[0].x isn’t a field'
		]);
	});

	test('required fields must be there; optional ones may be left out', () => {
		const { heading: _, ...withoutHeading } = good;
		expect(problems(withoutHeading)).toEqual(['props.heading is required']);
	});

	test.each([
		[{ heading: 'x'.repeat(81) }, 'props.heading is 81 characters; the limit is 80'],
		[{ heading: '' }, 'props.heading must be at least 1 characters'],
		[{ heading: 1 }, 'props.heading must be text'],
		[{ interval: 1 }, 'props.interval must be from 2 to 30'],
		[{ interval: 2.5 }, 'props.interval must be a whole number'],
		[{ interval: Number.NaN }, 'props.interval must be a number'],
		[{ interval: '5' }, 'props.interval must be a number'],
		[{ autoplay: 'yes' }, 'props.autoplay must be true or false'],
		[{ align: 'end' }, 'props.align must be one of start, center'],
		[{ slides: [] }, 'props.slides must have at least 1 items'],
		[{ slides: Array(4).fill(good.slides[0]) }, 'props.slides has 4 items; the limit is 3'],
		[{ slides: 'many' }, 'props.slides must be a list'],
		[
			{ slides: [{ image: 'javascript:alert(1)' }] },
			'props.slides[0].image must be an https: URL or a data: image'
		],
		[
			{ slides: [{ image: good.slides[0].image, link: 'http://example.com' }] },
			'props.slides[0].link must be an absolute https: URL'
		],
		[
			{ slides: [{ image: good.slides[0].image, link: '/relative' }] },
			'props.slides[0].link must be an absolute https: URL'
		]
	])('%o is refused', (change, problem) => {
		expect(problems({ ...good, ...change })).toEqual([problem]);
	});

	test('anything but plain data is refused', () => {
		expect(problems(null)).toEqual(['props must be a set of fields']);
		expect(problems([good])).toEqual(['props must be a set of fields']);
		expect(problems(new Date())).toEqual(['props must be plain data']);
		expect(
			problems({ ...good, slides: [Object.create({ image: 'https://a.example/x' })] })
		).toEqual(['props.slides[0] must be plain data']);
	});

	test('a prototype key is an unknown field, never a way in', () => {
		const hostile = JSON.parse(`{"__proto__": {"polluted": true}, "constructor": 1}`);
		expect(problems({ ...good, ...hostile })).toEqual([
			'props.__proto__ isn’t a field',
			'props.constructor isn’t a field'
		]);
		expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
	});

	test('a datetime is ISO 8601 with its offset, kept as given', () => {
		const ends: ObjectSchema = { type: 'object', fields: { endsAt: { type: 'datetime' } } };
		for (const endsAt of [
			'2026-12-01T23:59:00-05:00',
			'2026-12-01T23:59-05:00',
			'2026-12-02T04:59:00Z',
			'2028-02-29T12:00:00+14:00'
		]) {
			expect(validateProps(ends, { endsAt }, richText)).toEqual({ ok: true, value: { endsAt } });
		}
		for (const endsAt of [
			'2026-12-01T23:59:00',
			'2026-12-01',
			'2026-02-30T12:00:00Z',
			'2026-12-01T24:00:00Z',
			'2026-12-01T23:60:00Z',
			'2026-12-01T23:59:00+15:00',
			'2026-12-01 23:59:00Z',
			'2019-12-31T23:59:59Z',
			'2101-01-01T00:00:00Z',
			'  2026-12-01T23:59:00Z',
			1_796_000_000_000,
			'next Friday'
		]) {
			expect(problems({ endsAt }, ends)).toEqual([
				'props.endsAt must be a date and time with its offset, like 2026-12-01T23:59:00-05:00, from 2020 to 2100'
			]);
		}
	});
});

describe('schemaProblems', () => {
	test('a bounded schema has none', () => {
		expect(schemaProblems(slides)).toEqual([]);
	});

	test.each([
		[{ type: 'text', maxLength: 1_000_000 }, 'maxLength must be a whole number from 0 to 2000'],
		[{ type: 'richText', maxLength: Infinity }, 'maxLength must be a whole number from 0 to 20000'],
		[{ type: 'text', maxLength: 5, minLength: 6 }, 'minLength must be a whole number from 0 to 5'],
		[
			{ type: 'list', maxItems: 100_000, items: { type: 'boolean' } },
			'maxItems must be a whole number from 0 to 50'
		],
		[{ type: 'number', min: 5, max: 1 }, 'min and max must be finite, with min no more than max'],
		[{ type: 'number', min: 0, max: Infinity }, 'min and max must be finite'],
		[{ type: 'enum', values: [] }, 'an enum needs distinct values']
	] as const)('%o is unbounded or malformed', (field, problem) => {
		const found = schemaProblems({ type: 'object', fields: { field } });
		expect(found).toHaveLength(1);
		expect(found[0]).toContain(problem);
	});

	test('field names are camelCase', () => {
		expect(
			schemaProblems({
				type: 'object',
				fields: { __proto__: { type: 'boolean' }, $x: { type: 'boolean' } } as never
			})
		).toEqual(['props.$x: not an allowed field name']);
	});

	test('nesting is limited', () => {
		let schema: ObjectSchema = { type: 'object', fields: {} };
		for (let i = 0; i < 6; i++) schema = { type: 'object', fields: { inner: schema } };
		expect(schemaProblems(schema).join()).toContain('nested deeper than 4');
	});
});
