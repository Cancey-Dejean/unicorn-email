// The studio's side of an interactive draft (issue 77, design 29): where its slots are in the
// HTML, putting one in and taking one out, and the problems the components panel lists. Pure
// functions, so the panel and its tests share them.
//
// Problems come from the same code that checks a manifest when it's stored (`validateManifest`'s
// `validateProps`, and the sanitizer's slot count), so the studio never passes something publish
// would refuse, or the other way round.
import { parseFragment, type DefaultTreeAdapterMap } from 'parse5';
import type { Doc } from '../../convex/_generated/dataModel';
import { assetPath } from '../../convex/lib/assets';
import { maxManifestComponents } from '../../convex/lib/interactive/manifest';
import { validateProps, type PropSchema } from '../../convex/lib/interactive/props';
import { sanitizeFragment, slotTag } from '../../convex/lib/sanitize/html';
import { isAllowedUrl } from '../../convex/lib/sanitize/urls';
import type { RegistryEntry } from './registry';
import type { QuizProps } from './runtime/quiz';
import { studioDocs } from './studio-docs';

/** An interactive draft's components and static version, as `templates` stores them. */
export type InteractiveDraft = NonNullable<Doc<'templates'>['interactive']>;
export type PlacedComponent = InteractiveDraft['manifest'][number];

/** An empty slot, as Insert writes it. */
export const slotMarkup = `<${slotTag}></${slotTag}>`;

type Node = DefaultTreeAdapterMap['childNode'] | DefaultTreeAdapterMap['parentNode'];

/** Where each slot is in `html`, in document order: from its `<` to the end of its end tag. */
export function slotRanges(html: string): { from: number; to: number }[] {
	const ranges: { from: number; to: number }[] = [];
	const walk = (node: Node) => {
		if ('tagName' in node && node.tagName === slotTag && node.sourceCodeLocation) {
			const { startOffset, endOffset } = node.sourceCodeLocation;
			ranges.push({ from: startOffset, to: endOffset });
		}
		if ('childNodes' in node) for (const child of node.childNodes) walk(child);
	};
	walk(parseFragment(html, { sourceCodeLocationInfo: true }));
	return ranges;
}

/** How many slots the sanitizer keeps in `html`: the count publish checks the manifest against. */
export function slotCount(html: string) {
	return sanitizeFragment(html, { slots: true }).slots;
}

/** The manifest index a slot written at `offset` in `html` takes: the slots before it. */
export function slotIndexAt(html: string, offset: number) {
	return slotRanges(html).filter((range) => range.from < offset).length;
}

/** `html` without its `index`th slot, and the line break after it if there is one. */
export function removeSlot(html: string, index: number) {
	const range = slotRanges(html)[index];
	if (!range) return html;
	const to = html[range.to] === '\n' ? range.to + 1 : range.to;
	return html.slice(0, range.from) + html.slice(to);
}

/** `list` with the item at `from` moved to `to`. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
	const next = [...list];
	const [item] = next.splice(from, 1);
	if (item === undefined) return next;
	next.splice(to, 0, item);
	return next;
}

/** A first static version: the interactive HTML with each slot marked for its text. */
export function staticFromInteractive(html: string) {
	let index = 0;
	let out = '';
	let at = 0;
	for (const range of slotRanges(html)) {
		index++;
		out += `${html.slice(at, range.from)}<!-- Component ${index}: write it here as text -->`;
		at = range.to;
	}
	return out + html.slice(at);
}

/** The publisher's uploads: where their URLs start, and their IDs, when they have been read. */
export type DraftAssets = { origin: string; ids?: ReadonlySet<string> };

export type StudioProblem = {
	id: string;
	level: 'blocking' | 'warning';
	title: string;
	detail: string;
	/** Where to look, e.g. "Component 2 · Accordion". */
	where: string;
	/** The placed component it belongs to, by index. */
	component?: number;
	/** The prop it belongs to, e.g. `items.2.title`. */
	field?: string;
};

/** A component's title, or its registry name when the studio has no docs for it. */
export const componentTitle = (name: string) => studioDocs[name]?.title ?? name;

/** The label for the prop at `path` (`items.2.title` gives "Question 3"). */
export function fieldLabel(name: string, path: string) {
	const parts = path.split('.');
	const key = parts.filter((part) => !/^\d+$/.test(part)).join('.');
	const docs = studioDocs[name]?.fields[key];
	// A list item by its number, e.g. "Question 3", for `items.2`.
	const isItem = /^\d+$/.test(parts.at(-1) ?? '');
	const label = (isItem ? docs?.item : undefined) ?? docs?.label ?? key.split('.').at(-1) ?? path;
	const item = parts.findLast((part) => /^\d+$/.test(part));
	return item === undefined ? label : `${label} ${Number(item) + 1}`;
}

/** `props.items[2].title is required` as the field `items.2.title` and `is required`. */
export function parsePropProblem(problem: string): { field: string; message: string } {
	const match = /^props((?:\.[A-Za-z0-9]+|\[\d+\])*) (.+)$/.exec(problem);
	if (!match) return { field: '', message: problem };
	const field = match[1]!.replace(/\[(\d+)\]/g, '.$1').replace(/^\./, '');
	return { field, message: match[2]! };
}

const passThrough = (html: string) => html;

/** The value at `path` (`items.2.title`) in `props`, or undefined. */
function valueAt(props: unknown, path: string): unknown {
	let value = props;
	for (const key of path.split('.')) {
		if (typeof value !== 'object' || value === null || !Object.hasOwn(value, key)) return undefined;
		value = (value as Record<string, unknown>)[key];
	}
	return value;
}

/**
 * The image props in `value` with an address the reader's frame won't load: it loads images only
 * from Unicorn Email, so another site can't learn who opened the promotion (ADR-002).
 */
function unloadableImages(
	schema: PropSchema,
	value: unknown,
	{ origin, ids }: DraftAssets,
	path = ''
): { field: string; why: 'remote' | 'missing' }[] {
	const at = (key: string | number) => (path ? `${path}.${key}` : String(key));
	if (schema.type === 'image') {
		if (typeof value !== 'string' || !isAllowedUrl(value, 'image')) return [];
		const url = value.trim();
		if (/^data:/i.test(url)) return [];
		const ours = `${origin}${assetPath('')}`;
		if (!url.startsWith(ours)) return [{ field: path, why: 'remote' }];
		const id = /^\w*/.exec(url.slice(ours.length))![0];
		return ids && !ids.has(id) ? [{ field: path, why: 'missing' }] : [];
	}
	if (schema.type === 'list')
		return Array.isArray(value)
			? value.flatMap((item, n) => unloadableImages(schema.items, item, { origin, ids }, at(n)))
			: [];
	if (schema.type === 'object')
		return typeof value === 'object' && value !== null
			? Object.entries(schema.fields).flatMap(([key, field]) =>
					Object.hasOwn(value, key)
						? unloadableImages(
								field,
								(value as Record<string, unknown>)[key],
								{ origin, ids },
								at(key)
							)
						: []
				)
			: [];
	return [];
}

/** What a quiz's schema can't say: answers that don't line up with the results, and missing alt. */
function quizWarnings({ questions, results }: QuizProps) {
	const warnings: { field: string; title: string; detail: string }[] = [];
	questions.forEach(({ answers }, n) => {
		if (answers.length === results.length) return;
		warnings.push({
			field: `questions.${n}.answers`,
			title: `Question ${n + 1} has ${answers.length} answers for ${results.length} results`,
			detail:
				answers.length > results.length
					? 'Each answer points to the result in the same place. Readers won’t see the answers past the last result.'
					: 'Each answer points to the result in the same place, so this question can’t lead to every result.'
		});
	});
	results.forEach(({ image, alt }, n) => {
		if (image === undefined || alt !== undefined) return;
		warnings.push({
			field: `results.${n}.alt`,
			title: `Result ${n + 1}’s image has no alt text`,
			detail: 'Say what the image shows, for readers who can’t see it.'
		});
	});
	return warnings;
}

/**
 * Everything wrong with an interactive draft, blocking ones first. A blocking problem is one
 * publish would refuse; a warning is worth knowing but doesn't stop it.
 */
export function findProblems(
	{
		html,
		interactive,
		assets
	}: { html: string; interactive: InteractiveDraft; assets: DraftAssets },
	registry: readonly RegistryEntry[],
	now = Date.now()
): StudioProblem[] {
	const problems: StudioProblem[] = [];
	const { manifest, fallbackHtml } = interactive;
	const slots = slotCount(html);

	if (manifest.length === 0)
		problems.push({
			id: 'none',
			level: 'blocking',
			title: 'No components placed',
			detail: 'Insert a component, or make the promotion static again.',
			where: 'Components'
		});
	else if (manifest.length > maxManifestComponents)
		problems.push({
			id: 'too-many',
			level: 'blocking',
			title: `More than ${maxManifestComponents} components`,
			detail: `A promotion can place up to ${maxManifestComponents}. Remove ${manifest.length - maxManifestComponents}.`,
			where: 'Components'
		});
	if (manifest.length > 0 && slots !== manifest.length)
		problems.push({
			id: 'slots',
			level: 'blocking',
			title: 'Slots and components don’t match',
			detail: `The HTML has ${slots} ${slots === 1 ? 'slot' : 'slots'} for ${manifest.length} ${manifest.length === 1 ? 'component' : 'components'}. Each component needs its own empty ${slotMarkup}, in the same order.`,
			where: 'HTML'
		});

	manifest.forEach((item, index) => {
		const where = `Component ${index + 1} · ${componentTitle(item.name)}`;
		const entry = registry.find((e) => e.name === item.name && e.version === item.version);
		if (!entry) {
			problems.push({
				id: `missing-${index}`,
				level: 'blocking',
				title: `${item.name}@${item.version} isn’t an approved component`,
				detail: 'Remove it and insert an approved one.',
				where,
				component: index
			});
			return;
		}
		if (entry.withdrawn) {
			problems.push({
				id: `withdrawn-${index}`,
				level: 'blocking',
				title: `${item.name}@${item.version} was withdrawn`,
				detail: `${entry.withdrawn.reason} Remove it, or insert a newer version once one is approved.`,
				where,
				component: index
			});
			return;
		}
		const result = validateProps(entry.props, item.props, passThrough);
		if (!result.ok) {
			result.problems.forEach((text, n) => {
				const { field, message: said } = parsePropProblem(text);
				const message =
					said === 'must be at least 1 characters' || valueAt(item.props, field) === ''
						? 'can’t be empty'
						: said;
				const label = field ? fieldLabel(item.name, field) : 'Its props';
				problems.push({
					id: `prop-${index}-${n}`,
					level: 'blocking',
					title: `${label} ${message}`,
					detail: `${label} ${message}.`,
					where: field ? `${where} · ${label}` : where,
					component: index,
					field: field || undefined
				});
			});
		}
		for (const { field, why } of unloadableImages(entry.props, item.props, assets)) {
			const label = fieldLabel(item.name, field);
			problems.push({
				id: `image-${index}-${field}`,
				level: 'blocking',
				title:
					why === 'remote' ? `${label} is on another site` : `${label} was deleted or isn’t yours`,
				detail:
					why === 'remote'
						? 'Promotions only show images uploaded here, so other sites can’t track readers. Upload it in Images, choose Copy URL in its menu, and paste that.'
						: 'Choose another in Images: Copy URL is in each image’s menu.',
				where: `${where} · ${label}`,
				component: index,
				field
			});
		}
		const endsAt = (item.props as { endsAt?: unknown } | null)?.endsAt;
		if (item.name === 'countdown' && typeof endsAt === 'string' && Date.parse(endsAt) < now)
			problems.push({
				id: `ended-${index}`,
				level: 'warning',
				title: 'The countdown has already ended',
				detail: 'Readers will see its “When it ends” text in place of the tiles.',
				where: `${where} · ${fieldLabel(item.name, 'endsAt')}`,
				component: index,
				field: 'endsAt'
			});
		// Only once its props pass, so their shape is known and one mistake isn't listed twice.
		if (item.name === 'quiz' && result.ok)
			for (const { field, title, detail } of quizWarnings(item.props as QuizProps))
				problems.push({
					id: `quiz-${index}-${field}`,
					level: 'warning',
					title,
					detail,
					// The question or result it's in, e.g. "Question 2" for `questions.1.answers`.
					where: `${where} · ${fieldLabel(item.name, field.replace(/\.\w+$/, ''))}`,
					component: index,
					field
				});
	});

	if (fallbackHtml.trim() === '')
		problems.push({
			id: 'static',
			level: 'blocking',
			title: 'Write a static version',
			detail:
				'Readers see it when script is off, when interactive promotions are switched off, or when a component is withdrawn.',
			where: 'Static version'
		});
	else if (slotRanges(fallbackHtml).length > 0)
		problems.push({
			id: 'static-slots',
			level: 'warning',
			title: 'The static version has slots',
			detail: 'It can’t hold components, so its slots are removed when it’s published.',
			where: 'Static version'
		});

	return problems.sort((a, b) => Number(a.level === 'warning') - Number(b.level === 'warning'));
}
