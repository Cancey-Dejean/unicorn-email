'use client';

// The design's mock interactive draft: an Alder & Oak promotion with two components placed, its
// static version, what the checks find, and the scenes the controls switch between. Not part of
// the design.
//
// In the app the manifest is checked by the same code the frames server and the runtime use
// (`validateManifest`, ADR-004), and the preview runs on the third origin. Here the problems are
// written out for each scene, and the components are drawn in React.
import { useState } from 'react';

export type Scene = 'editing' | 'problem' | 'no-fallback' | 'withdrawn';

export const scenes: { value: Scene; label: string }[] = [
	{ value: 'editing', label: 'Editing' },
	{ value: 'problem', label: 'A prop to fix' },
	{ value: 'no-fallback', label: 'No static version' },
	{ value: 'withdrawn', label: 'Component withdrawn' }
];

export type ComponentName = 'countdown' | 'carousel' | 'accordion';

export type CountdownProps = {
	endsAt: string;
	label: string;
	endedText: string;
	units: 'seconds' | 'minutes';
};
export type AccordionProps = {
	label: string;
	items: { title: string; body: string }[];
	openFirst: boolean;
	allowMultiple: boolean;
};
export type CarouselProps = {
	label: string;
	slides: { title: string; alt: string }[];
	aspect: 'landscape' | 'square' | 'portrait';
};

export type Placed =
	| { name: 'countdown'; version: string; props: CountdownProps }
	| { name: 'accordion'; version: string; props: AccordionProps }
	| { name: 'carousel'; version: string; props: CarouselProps };

type Row = { name: string; note: string };

/** What the registry offers, as the studio lists it. Mirrors `lib/interactive/registry.ts`. */
export const catalog: {
	name: ComponentName;
	version: string;
	title: string;
	summary: string;
	events: Row[];
	properties: Row[];
	parts: Row[];
	css: string;
	fallback: string;
}[] = [
	{
		name: 'countdown',
		version: '1.0.0',
		title: 'Countdown',
		summary: 'Days, hours, minutes and seconds to a time you set. Pauses off screen.',
		events: [{ name: 'ended', note: 'it reached zero while the reader had it open' }],
		properties: [
			{ name: '--countdown-tile-bg', note: 'the tiles' },
			{ name: '--countdown-tile-fg', note: 'the numbers' },
			{ name: '--countdown-accent', note: 'the last hour' },
			{ name: '--countdown-radius', note: 'tile corners' },
			{ name: '--countdown-font', note: 'all its text' }
		],
		parts: [
			{ name: 'heading', note: 'the label' },
			{ name: 'unit', note: 'one tile' },
			{ name: 'value', note: 'a number' },
			{ name: 'ended', note: 'the text once it ends' }
		],
		css: 'unicorn-slot {\n  --countdown-tile-bg: #1c1917;\n  --countdown-accent: #b45309;\n}',
		fallback: 'Write the end date and time as text: “Sale ends 31 December at midnight”.'
	},
	{
		name: 'carousel',
		version: '1.0.0',
		title: 'Carousel',
		summary: 'A row of cards readers swipe, the next one peeking in. Never moves by itself.',
		events: [
			{ name: 'browsed', note: 'moved past the first card, once' },
			{ name: 'opened', note: 'opened a card’s link' }
		],
		properties: [
			{ name: '--carousel-card-bg', note: 'the cards' },
			{ name: '--carousel-control-bg', note: 'the arrows' },
			{ name: '--carousel-radius', note: 'card corners' },
			{ name: '--carousel-gap', note: 'space between cards' }
		],
		parts: [
			{ name: 'slide', note: 'one card' },
			{ name: 'image', note: 'its image' },
			{ name: 'title', note: 'its title' },
			{ name: 'link', note: 'its link' }
		],
		css: 'unicorn-slot::part(slide) {\n  border: 1px solid #052e16;\n}',
		fallback: 'Show the first card, or all of them stacked, with ordinary links.'
	},
	{
		name: 'accordion',
		version: '1.0.0',
		title: 'Accordion',
		summary: 'Questions in separate cards, each opening to show its answer.',
		events: [{ name: 'expanded', note: 'the reader opened an answer, once; never which' }],
		properties: [
			{ name: '--accordion-card-bg', note: 'a closed card' },
			{ name: '--accordion-open-bg', note: 'the open card’s tint' },
			{ name: '--accordion-border', note: 'card borders' },
			{ name: '--accordion-radius', note: 'card corners' },
			{ name: '--accordion-gap', note: 'space between cards' }
		],
		parts: [
			{ name: 'item', note: 'one card' },
			{ name: 'summary', note: 'the question' },
			{ name: 'marker', note: 'the chevron' },
			{ name: 'body', note: 'the answer' }
		],
		css: 'unicorn-slot {\n  --accordion-open-bg: #fef3c7;\n  --accordion-radius: 4px;\n}',
		fallback: 'Write every question with its answer under it, all open.'
	}
];

export const catalogEntry = (name: ComponentName) => catalog.find((c) => c.name === name)!;

/** The time the design pretends it is, so the countdown always shows the same numbers. */
export const now = new Date('2026-11-29T12:00:00-05:00');

const startCountdown: CountdownProps = {
	endsAt: '2026-12-31T23:59',
	label: 'Sale ends in',
	endedText: 'The sale has ended. Thank you!',
	units: 'seconds'
};

const startAccordion: AccordionProps = {
	label: 'Before you order',
	items: [
		{
			title: 'How long does a made-to-order piece take?',
			body: 'Six to eight weeks. We send a photo from the workshop before it ships.'
		},
		{
			title: 'What does delivery cost?',
			body: 'Free on orders over $800; otherwise $45 for a chair and $120 for a table.'
		},
		{
			title: 'Can I return a made-to-order piece?',
			body: 'Yes, within 30 days, in the condition it arrived. We collect it for free.'
		}
	],
	openFirst: false,
	allowMultiple: true
};

const defaults: Record<ComponentName, () => Placed> = {
	countdown: () => ({ name: 'countdown', version: '1.0.0', props: { ...startCountdown } }),
	accordion: () => ({
		name: 'accordion',
		version: '1.0.0',
		props: {
			label: '',
			items: [
				{ title: 'First question', body: 'Its answer.' },
				{ title: 'Second question', body: 'Its answer.' }
			],
			openFirst: false,
			allowMultiple: true
		}
	}),
	carousel: () => ({
		name: 'carousel',
		version: '1.0.0',
		props: {
			label: 'The collection',
			slides: [
				{ title: 'Oak dining table', alt: 'A long oak table set for six' },
				{ title: 'Walnut sideboard', alt: 'A low walnut sideboard with brass handles' }
			],
			aspect: 'landscape'
		}
	})
};

export const startHtml = `<header class="brand">Alder &amp; Oak</header>
<h1>The Winter Collection, 30% off</h1>
<p class="lede">Made to order in oak, walnut and ash.</p>
<unicorn-slot></unicorn-slot>
<p>Every piece is built in our workshop in Vermont.</p>
<unicorn-slot></unicorn-slot>
<a class="button" href="https://alderandoak.example/winter">Shop the collection</a>
<footer>Free delivery on orders over $800.</footer>`;

export const startCss = `.brand { font: 500 14px/1 system-ui; }
h1 { font: 600 28px/1.2 system-ui; text-align: center; }
.lede { color: #57534e; text-align: center; }
unicorn-slot {
  --countdown-tile-bg: #1c1917;
  --accordion-open-bg: #fffbeb;
}`;

export const startFallback = `<header class="brand">Alder &amp; Oak</header>
<h1>The Winter Collection, 30% off</h1>
<p class="lede">Made to order in oak, walnut and ash.</p>
<p class="ends">Sale ends 31 December at midnight.</p>
<p>Every piece is built in our workshop in Vermont.</p>
<h2>Before you order</h2>
<h3>How long does a made-to-order piece take?</h3>
<p>Six to eight weeks. We send a photo from the workshop before it ships.</p>
<!-- … the other two questions … -->
<a class="button" href="https://alderandoak.example/winter">Shop the collection</a>`;

export type Problem = {
	id: string;
	level: 'blocking' | 'warning';
	title: string;
	detail: string;
	/** Where to look, e.g. "Component 2 · question 3". */
	where: string;
	/** The placed component it belongs to, by index. */
	component?: number;
	/** The prop it belongs to, e.g. `items.2.title`. */
	field?: string;
};

export type PreviewMode = 'interactive' | 'static';

/** What the runtime did with the manifest, as the preview reports it (`data-unicorn-runtime`). */
export type RuntimeState =
	| { state: 'mounted'; count: number }
	| { state: 'refused'; reason: string }
	| { state: 'fallback'; reason: string };

export function useStudio() {
	const [scene, setSceneState] = useState<Scene>('editing');
	const [html, setHtml] = useState(startHtml);
	const [css, setCss] = useState(startCss);
	const [fallback, setFallback] = useState(startFallback);
	const [placed, setPlaced] = useState<Placed[]>([
		{ name: 'countdown', version: '1.0.0', props: { ...startCountdown } },
		{ name: 'accordion', version: '1.0.0', props: structuredClone(startAccordion) }
	]);
	const [selected, setSelected] = useState<number | null>(1);
	const [preview, setPreview] = useState<PreviewMode>('interactive');
	const [reducedMotion, setReducedMotion] = useState(false);

	function setScene(next: Scene) {
		setSceneState(next);
		const accordion = structuredClone(startAccordion);
		if (next === 'problem') accordion.items[2]!.title = '';
		setPlaced([
			{ name: 'countdown', version: '1.0.0', props: { ...startCountdown } },
			{ name: 'accordion', version: '1.0.0', props: accordion }
		]);
		setFallback(next === 'no-fallback' ? '' : startFallback);
		setHtml(startHtml);
		setSelected(next === 'withdrawn' ? 0 : 1);
		setPreview('interactive');
	}

	function update(index: number, props: Placed['props']) {
		setPlaced((list) =>
			list.map((item, i) => (i === index ? ({ ...item, props } as Placed) : item))
		);
	}

	/** Puts a slot in the HTML and adds the component, in the same place in the list. */
	function insert(name: ComponentName) {
		const at = placed.length;
		setPlaced((list) => [...list, defaults[name]()]);
		setHtml((text) =>
			text.replace('<a class="button"', '<unicorn-slot></unicorn-slot>\n<a class="button"')
		);
		setSelected(at);
	}

	function remove(index: number) {
		setPlaced((list) => list.filter((_, i) => i !== index));
		let seen = -1;
		setHtml((text) =>
			text.replace(/<unicorn-slot><\/unicorn-slot>\n?/g, (slot) => (++seen === index ? '' : slot))
		);
		setSelected(null);
	}

	const withdrawn = scene === 'withdrawn' ? 0 : null;
	const problems = findProblems({ placed, fallback, withdrawn });
	const blocking = problems.filter((p) => p.level === 'blocking').length;
	const runtime: RuntimeState =
		withdrawn !== null
			? {
					state: 'fallback',
					reason: 'countdown@1.0.0 was withdrawn, so readers get the static version.'
				}
			: problems.some((p) => p.level === 'blocking' && p.component !== undefined)
				? {
						state: 'refused',
						reason: 'A component’s props don’t pass its schema, so nothing mounts.'
					}
				: { state: 'mounted', count: placed.length };

	return {
		scene,
		setScene,
		html,
		setHtml,
		css,
		setCss,
		fallback,
		setFallback,
		placed,
		update,
		insert,
		remove,
		selected,
		setSelected,
		preview,
		setPreview,
		reducedMotion,
		setReducedMotion,
		problems,
		blocking,
		runtime,
		withdrawn,
		slots: (html.match(/<unicorn-slot>/g) ?? []).length
	};
}

export type Studio = ReturnType<typeof useStudio>;

function findProblems({
	placed,
	fallback,
	withdrawn
}: {
	placed: Placed[];
	fallback: string;
	withdrawn: number | null;
}): Problem[] {
	const list: Problem[] = [];
	placed.forEach((item, i) => {
		const where = `Component ${i + 1} · ${catalogEntry(item.name).title}`;
		if (i === withdrawn)
			list.push({
				id: `withdrawn-${i}`,
				level: 'warning',
				title: `${item.name}@${item.version} was withdrawn`,
				detail:
					'It miscounted across a daylight-saving change. Readers see your static version until you remove it or a fixed version is approved.',
				where,
				component: i
			});
		if (item.name === 'accordion')
			item.props.items.forEach((entry, n) => {
				if (entry.title.trim() === '')
					list.push({
						id: `title-${i}-${n}`,
						level: 'blocking',
						title: `Question ${n + 1} is empty`,
						detail: 'Every question needs a title of 1 to 100 characters.',
						where: `${where} · question ${n + 1}`,
						component: i,
						field: `items.${n}.title`
					});
			});
		if (item.name === 'countdown' && new Date(item.props.endsAt) < now)
			list.push({
				id: `ended-${i}`,
				level: 'warning',
				title: 'The countdown has already ended',
				detail: `Readers will see “${item.props.endedText}”.`,
				where,
				component: i,
				field: 'endsAt'
			});
	});
	if (fallback.trim() === '')
		list.push({
			id: 'fallback',
			level: 'blocking',
			title: 'Write a static version',
			detail:
				'Readers see it when script is off, when interactive promotions are switched off, or when a component is withdrawn. It can’t hold components.',
			where: 'Static version'
		});
	return list;
}
