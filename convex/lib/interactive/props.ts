// Prop schemas for registry components (ADR-004, "The component registry"; threat model T2 and
// T8). A component is configured only by its props, and every prop has a schema with bounds, so a
// designer can't drive a component into unbounded work or hand it anything but plain data.
//
// Pure functions with no DOM, used by `storeInteractiveArtifact` when a revision is stored and by
// the runtime in the frame.
import { isAllowedUrl } from '../sanitize/urls';

/** Plain text, rendered with `textContent`, never as markup. */
export type TextSchema = { type: 'text'; maxLength: number; minLength?: number };
/** Markup that goes through the promotion sanitizer and is stored sanitized. */
export type RichTextSchema = { type: 'richText'; maxLength: number };
export type NumberSchema = { type: 'number'; min: number; max: number; integer?: boolean };
export type BooleanSchema = { type: 'boolean' };
export type EnumSchema = { type: 'enum'; values: readonly string[] };
/**
 * A moment in time, as ISO 8601 with its offset from UTC, e.g. `2026-12-01T23:59:00-05:00`. The
 * offset is kept, so a component can show the time zone the designer meant; it must fall within
 * `propLimits.years`.
 */
export type DateTimeSchema = { type: 'datetime' };
/** An absolute `https:` URL the reader may click. */
export type LinkSchema = { type: 'link' };
/** An image URL, as the sanitizer allows in `src`. The frame's CSP limits it to the asset route. */
export type ImageSchema = { type: 'image' };
export type ListSchema = { type: 'list'; items: PropSchema; maxItems: number; minItems?: number };
export type ObjectSchema = {
	type: 'object';
	fields: Readonly<Record<string, PropSchema>>;
	/** Fields that may be left out. Every other field is required. */
	optional?: readonly string[];
};

export type PropSchema =
	| TextSchema
	| RichTextSchema
	| NumberSchema
	| BooleanSchema
	| EnumSchema
	| DateTimeSchema
	| LinkSchema
	| ImageSchema
	| ListSchema
	| ObjectSchema;

/** Every string and list a schema allows has an upper bound no higher than these. */
export const propLimits = {
	textLength: 2_000,
	richTextLength: 20_000,
	listItems: 50,
	urlLength: 2_000,
	depth: 4,
	/** The years a `datetime` may fall in, in UTC. */
	years: [2020, 2100]
} as const;

/** Field names a component may use: lowercase camelCase, nothing a prototype or Convex reserves. */
const fieldName = /^[a-z][a-zA-Z0-9]{0,39}$/;

/**
 * How rich text is cleaned: the promotion sanitizer's HTML filter in Convex. Returns the sanitized
 * markup. Passed in so this file needs neither parse5 nor the DOM.
 */
export type RichTextSanitizer = (html: string) => string;

export type PropsResult = { ok: true; value: unknown } | { ok: false; problems: string[] };

/**
 * Checks `value` against `schema` and returns it rebuilt from what the schema allows, with rich
 * text sanitized. Anything the schema doesn't name, including extra fields, is a problem rather
 * than being dropped, so the designer is told.
 */
export function validateProps(
	schema: PropSchema,
	value: unknown,
	sanitizeRichText: RichTextSanitizer
): PropsResult {
	const problems: string[] = [];
	const result = check(schema, value, 'props', problems, sanitizeRichText);
	return problems.length > 0 ? { ok: false, problems } : { ok: true, value: result };
}

function check(
	schema: PropSchema,
	value: unknown,
	path: string,
	problems: string[],
	sanitizeRichText: RichTextSanitizer
): unknown {
	const fail = (message: string) => {
		problems.push(`${path} ${message}`);
		return undefined;
	};
	switch (schema.type) {
		case 'text':
		case 'richText': {
			if (typeof value !== 'string') return fail('must be text');
			if (value.length > schema.maxLength)
				return fail(`is ${value.length} characters; the limit is ${schema.maxLength}`);
			if (schema.type === 'text') {
				if (value.length < (schema.minLength ?? 0))
					return fail(`must be at least ${schema.minLength} characters`);
				return value;
			}
			return sanitizeRichText(value);
		}
		case 'number': {
			if (typeof value !== 'number' || !Number.isFinite(value)) return fail('must be a number');
			if (schema.integer && !Number.isInteger(value)) return fail('must be a whole number');
			if (value < schema.min || value > schema.max)
				return fail(`must be from ${schema.min} to ${schema.max}`);
			return value;
		}
		case 'boolean':
			return typeof value === 'boolean' ? value : fail('must be true or false');
		case 'enum':
			return typeof value === 'string' && schema.values.includes(value)
				? value
				: fail(`must be one of ${schema.values.join(', ')}`);
		case 'datetime':
			return isDateTime(value)
				? value
				: fail(
						`must be a date and time with its offset, like 2026-12-01T23:59:00-05:00, from ${propLimits.years[0]} to ${propLimits.years[1]}`
					);
		case 'link':
		case 'image': {
			if (typeof value !== 'string' || value.length > propLimits.urlLength)
				return fail('must be a URL');
			if (!isAllowedUrl(value, schema.type))
				return fail(
					schema.type === 'link'
						? 'must be an absolute https: URL'
						: 'must be an https: URL or a data: image'
				);
			return value.trim();
		}
		case 'list': {
			if (!Array.isArray(value)) return fail('must be a list');
			if (value.length > schema.maxItems)
				return fail(`has ${value.length} items; the limit is ${schema.maxItems}`);
			if (value.length < (schema.minItems ?? 0))
				return fail(`must have at least ${schema.minItems} items`);
			return value.map((item, index) =>
				check(schema.items, item, `${path}[${index}]`, problems, sanitizeRichText)
			);
		}
		case 'object': {
			if (typeof value !== 'object' || value === null || Array.isArray(value))
				return fail('must be a set of fields');
			if (Object.getPrototypeOf(value) !== Object.prototype) return fail('must be plain data');
			const given = value as Record<string, unknown>;
			const optional = new Set(schema.optional);
			const result: Record<string, unknown> = {};
			for (const key of Object.keys(given)) {
				if (!Object.hasOwn(schema.fields, key)) problems.push(`${path}.${key} isn’t a field`);
			}
			for (const [key, field] of Object.entries(schema.fields)) {
				if (!Object.hasOwn(given, key) || given[key] === undefined) {
					if (!optional.has(key)) problems.push(`${path}.${key} is required`);
					continue;
				}
				result[key] = check(field, given[key], `${path}.${key}`, problems, sanitizeRichText);
			}
			return result;
		}
	}
}

const dateTimePattern =
	/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(?:Z|([+-])(\d{2}):(\d{2}))$/;

/**
 * Whether `value` is a `datetime` prop: ISO 8601 to the minute or second, with `Z` or an offset,
 * naming a real date (no 30 February) and time, within `propLimits.years`.
 */
export function isDateTime(value: unknown): value is string {
	if (typeof value !== 'string') return false;
	const match = dateTimePattern.exec(value);
	if (match === null) return false;
	const [year, month, day, hour, minute, second, offsetHours, offsetMinutes] = [
		1, 2, 3, 4, 5, 6, 8, 9
	].map((group) => Number(match[group] ?? 0));
	const local = Date.UTC(year, month - 1, day, hour, minute, second);
	const parts = new Date(local);
	if (
		parts.getUTCFullYear() !== year ||
		parts.getUTCMonth() !== month - 1 ||
		parts.getUTCDate() !== day ||
		parts.getUTCHours() !== hour ||
		parts.getUTCMinutes() !== minute ||
		parts.getUTCSeconds() !== second ||
		offsetHours > 14 ||
		offsetMinutes > 59
	)
		return false;
	const sign = match[7] === '-' ? -1 : 1;
	const utcYear = new Date(
		local - sign * (offsetHours * 60 + offsetMinutes) * 60_000
	).getUTCFullYear();
	return utcYear >= propLimits.years[0] && utcYear <= propLimits.years[1];
}

/**
 * Every way a schema breaks the registry's rules: a bound missing, out of order or above
 * `propLimits`, an empty enum, an odd field name, or nesting deeper than `propLimits.depth`.
 * The registry's tests and build run it on every entry, so an unbounded prop can't be added.
 */
export function schemaProblems(schema: PropSchema, path = 'props', depth = 0): string[] {
	const problems: string[] = [];
	const bounded = (name: string, value: number | undefined, limit: number) => {
		if (value === undefined || !Number.isInteger(value) || value < 0 || value > limit)
			problems.push(`${path}: ${name} must be a whole number from 0 to ${limit}`);
	};
	if (depth > propLimits.depth) return [`${path}: nested deeper than ${propLimits.depth}`];
	switch (schema.type) {
		case 'text':
			bounded('maxLength', schema.maxLength, propLimits.textLength);
			if (schema.minLength !== undefined) {
				bounded('minLength', schema.minLength, schema.maxLength);
			}
			break;
		case 'richText':
			bounded('maxLength', schema.maxLength, propLimits.richTextLength);
			break;
		case 'number':
			if (!Number.isFinite(schema.min) || !Number.isFinite(schema.max) || schema.min > schema.max)
				problems.push(`${path}: min and max must be finite, with min no more than max`);
			break;
		case 'enum':
			if (schema.values.length === 0 || new Set(schema.values).size !== schema.values.length)
				problems.push(`${path}: an enum needs distinct values`);
			break;
		case 'list':
			bounded('maxItems', schema.maxItems, propLimits.listItems);
			if (schema.minItems !== undefined) bounded('minItems', schema.minItems, schema.maxItems);
			problems.push(...schemaProblems(schema.items, `${path}[]`, depth + 1));
			break;
		case 'object':
			for (const [key, field] of Object.entries(schema.fields)) {
				if (!fieldName.test(key)) problems.push(`${path}.${key}: not an allowed field name`);
				problems.push(...schemaProblems(field, `${path}.${key}`, depth + 1));
			}
			for (const key of schema.optional ?? []) {
				if (!Object.hasOwn(schema.fields, key))
					problems.push(`${path}: optional field ${key} isn’t a field`);
			}
			break;
	}
	return problems;
}
