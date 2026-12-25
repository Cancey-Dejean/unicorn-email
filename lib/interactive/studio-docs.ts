// What the studio says about each registry component (issue 77, design 29): its title and a line
// on what it does for Insert, a label and hint for each prop in its form, and the "For designers"
// notes: custom properties, `::part()` names, a CSS sample and what to write in the static
// version.
//
// Kept apart from `registry.ts` so the reviewed registry, and the runtime bundle built from it,
// don't change for studio wording. `studio-docs.test.ts` checks every registry entry has docs, that
// every prop documented is in its schema, and that every custom property and part named here is in
// the component's code in `runtime/`.

/** A name and a few words on what it styles or means. */
export type DocRow = { name: string; note: string };

/** How a prop shows in the props form. Keyed by its path, with list items unnumbered. */
export type FieldDoc = {
	label: string;
	hint?: string;
	/** For a list: what one of its items is called, e.g. "Question". */
	item?: string;
};

export type ComponentDocs = {
	title: string;
	summary: string;
	/** By path: `label`, `items.title` for each item's title. Unlisted fields use their name. */
	fields: Readonly<Record<string, FieldDoc>>;
	/** What a new one starts with, so it passes its schema straight away where it can. */
	starter: () => unknown;
	properties: readonly DocRow[];
	parts: readonly DocRow[];
	events: readonly DocRow[];
	css: string;
	/** What to write in the static version in its place. */
	staticVersion: string;
};

/** A month from now at midnight, in the designer's own time zone, for a new countdown. */
function aMonthFromNow() {
	const date = new Date();
	date.setMonth(date.getMonth() + 1);
	date.setHours(23, 59, 0, 0);
	return withOffset(date);
}

/** `date` as ISO 8601 in the browser's time zone, with its offset, e.g. `…T23:59:00-05:00`. */
export function withOffset(date: Date) {
	const pad = (n: number) => String(Math.abs(n)).padStart(2, '0');
	const offset = -date.getTimezoneOffset();
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00${offset < 0 ? '-' : '+'}${pad(Math.trunc(offset / 60))}:${pad(offset % 60)}`;
}

export const studioDocs: Readonly<Record<string, ComponentDocs>> = {
	countdown: {
		title: 'Countdown',
		summary: 'Days, hours, minutes and seconds to a time you set. Pauses off screen.',
		fields: {
			endsAt: {
				label: 'Ends at',
				hint: 'In your time zone. Readers see the time left, wherever they are.'
			},
			label: { label: 'Label', hint: 'Above the tiles, and what screen readers hear.' },
			endedText: { label: 'When it ends', hint: 'Shown in place of the tiles.' },
			units: { label: 'Smallest unit' },
			unitLabels: {
				label: 'Tile labels',
				hint: 'For a promotion not in English. Leave out to use days, hours, minutes, seconds.'
			},
			'unitLabels.days': { label: 'Days' },
			'unitLabels.hours': { label: 'Hours' },
			'unitLabels.minutes': { label: 'Minutes' },
			'unitLabels.seconds': { label: 'Seconds' }
		},
		starter: () => ({
			endsAt: aMonthFromNow(),
			label: 'Sale ends in',
			endedText: 'The sale has ended.'
		}),
		properties: [
			{ name: '--countdown-tile-bg', note: 'the tiles' },
			{ name: '--countdown-tile-fg', note: 'the numbers' },
			{ name: '--countdown-accent', note: 'the tiles in the last hour' },
			{ name: '--countdown-radius', note: 'tile corners' },
			{ name: '--countdown-font', note: 'all its text' }
		],
		parts: [
			{ name: 'heading', note: 'the label' },
			{ name: 'unit', note: 'one tile' },
			{ name: 'value', note: 'a number; also `final` in the last hour' },
			{ name: 'label', note: 'the word under a number' },
			{ name: 'ended', note: 'the text once it ends' }
		],
		events: [{ name: 'ended', note: 'it reached zero while the reader had it open' }],
		css: 'unicorn-slot {\n  --countdown-tile-bg: #1c1917;\n  --countdown-accent: #b45309;\n}\nunicorn-slot::part(value final) {\n  font-weight: 700;\n}',
		staticVersion: 'Write the end date and time as text, e.g. “Sale ends 31 December at midnight”.'
	},
	carousel: {
		title: 'Carousel',
		summary: 'A row of cards readers swipe, the next one peeking in. Never moves by itself.',
		fields: {
			label: { label: 'Label', hint: 'Above the cards, and what screen readers hear.' },
			slides: { label: 'Cards', item: 'Card' },
			'slides.image': {
				label: 'Image',
				hint: 'One you uploaded: open Images, then Copy URL in its menu.'
			},
			'slides.alt': {
				label: 'Alt text',
				hint: 'What the image shows, for readers who can’t see it.'
			},
			'slides.title': { label: 'Title' },
			'slides.caption': { label: 'Caption' },
			'slides.link': { label: 'Link', hint: 'Opens in a new tab. An absolute https: URL.' },
			'slides.linkText': { label: 'Link text', hint: 'Without it, the title is the link.' },
			aspect: { label: 'Image shape' },
			perView: { label: 'Cards in view', hint: '“two” shows two and a bit on a wide screen.' }
		},
		starter: () => ({
			label: 'The collection',
			slides: [
				{ image: '', alt: '', title: 'First card' },
				{ image: '', alt: '', title: 'Second card' }
			]
		}),
		properties: [
			{ name: '--carousel-card-bg', note: 'the cards' },
			{ name: '--carousel-control-bg', note: 'the arrows' },
			{ name: '--carousel-control-fg', note: 'the arrows’ icons' },
			{ name: '--carousel-radius', note: 'card corners' },
			{ name: '--carousel-gap', note: 'space between cards' },
			{ name: '--carousel-font', note: 'all its text' }
		],
		parts: [
			{ name: 'heading', note: 'the label' },
			{ name: 'previous', note: 'the back arrow' },
			{ name: 'next', note: 'the forward arrow' },
			{ name: 'slide', note: 'one card' },
			{ name: 'image', note: 'its image' },
			{ name: 'title', note: 'its title' },
			{ name: 'caption', note: 'its caption' },
			{ name: 'link', note: 'its link' }
		],
		events: [
			{ name: 'browsed', note: 'moved past the first card, once' },
			{ name: 'opened', note: 'opened a card’s link' }
		],
		css: 'unicorn-slot {\n  --carousel-card-bg: #f5f5f4;\n}\nunicorn-slot::part(slide) {\n  border: 1px solid #d6d3d1;\n}',
		staticVersion: 'Show the cards stacked, or just the first, each with an ordinary link.'
	},
	accordion: {
		title: 'Accordion',
		summary: 'Questions in separate cards, each opening to show its answer.',
		fields: {
			label: {
				label: 'Label',
				hint: 'A heading above the questions, and the name screen readers hear.'
			},
			items: { label: 'Questions', item: 'Question' },
			'items.title': { label: 'Question' },
			'items.body': { label: 'Answer', hint: 'Bold, italics, lists and links are kept.' },
			openFirst: { label: 'Start with the first answer open' },
			allowMultiple: { label: 'Let several answers be open at once' }
		},
		starter: () => ({
			items: [
				{ title: 'First question', body: 'Its answer.' },
				{ title: 'Second question', body: 'Its answer.' }
			]
		}),
		properties: [
			{ name: '--accordion-card-bg', note: 'a closed card' },
			{ name: '--accordion-open-bg', note: 'the open card’s tint' },
			{ name: '--accordion-border', note: 'card borders' },
			{ name: '--accordion-radius', note: 'card corners' },
			{ name: '--accordion-gap', note: 'space between cards' },
			{ name: '--accordion-font', note: 'all its text' }
		],
		parts: [
			{ name: 'heading', note: 'the label' },
			{ name: 'item', note: 'one card' },
			{ name: 'summary', note: 'the question' },
			{ name: 'marker', note: 'the chevron' },
			{ name: 'body', note: 'the answer' }
		],
		events: [{ name: 'expanded', note: 'the reader opened an answer, once; never which' }],
		css: 'unicorn-slot {\n  --accordion-open-bg: #fef3c7;\n  --accordion-radius: 4px;\n}',
		staticVersion: 'Write every question with its answer under it, all open.'
	},
	tabs: {
		title: 'Tabs',
		summary: 'Short panels sharing one space, their names in a row above. One shows at a time.',
		fields: {
			label: {
				label: 'Label',
				hint: 'What the tabs are about, for screen readers. It isn’t shown.'
			},
			items: { label: 'Tabs', item: 'Tab' },
			'items.title': { label: 'Name', hint: 'Short: the names share one row.' },
			'items.body': {
				label: 'Panel',
				hint: 'Bold, italics, lists and links are kept. Keep the panels about the same length.'
			}
		},
		starter: () => ({
			label: 'About this product',
			items: [
				{ title: 'First tab', body: 'Its text.' },
				{ title: 'Second tab', body: 'Its text.' }
			]
		}),
		properties: [
			{ name: '--tabs-color', note: 'the other tabs’ text' },
			{ name: '--tabs-active-color', note: 'the chosen tab’s text' },
			{ name: '--tabs-line', note: 'the hairline under the row' },
			{ name: '--tabs-indicator', note: 'the line under the chosen tab' },
			{ name: '--tabs-gap', note: 'space between tabs' },
			{ name: '--tabs-font', note: 'all its text' }
		],
		parts: [
			{ name: 'list', note: 'the row of tabs' },
			{ name: 'tab', note: 'one tab' },
			{ name: 'indicator', note: 'the line under the chosen tab' },
			{ name: 'panel', note: 'the text under the row' }
		],
		events: [{ name: 'switched', note: 'the reader chose another tab, once; never which' }],
		css: 'unicorn-slot {\n  --tabs-active-color: #052e16;\n  --tabs-indicator: #b45309;\n}',
		staticVersion: 'Write every panel one after another, each under its name as a heading.'
	},
	quiz: {
		title: 'Quiz',
		summary: 'A few questions, one at a time, that match the reader to one of your results.',
		fields: {
			title: { label: 'Title', hint: 'Above the questions, e.g. “Which table suits you?”.' },
			questions: { label: 'Questions', item: 'Question' },
			'questions.text': {
				label: 'Question',
				hint: 'Put the one that matters most first: it decides a tie.'
			},
			'questions.answers': {
				label: 'Answers',
				item: 'Answer',
				hint: 'In the same order as your results: the first answer points to the first result.'
			},
			results: { label: 'Results', item: 'Result' },
			'results.title': { label: 'Name' },
			'results.text': { label: 'Text' },
			'results.link': { label: 'Link', hint: 'Opens in a new tab. An absolute https: URL.' },
			'results.linkText': { label: 'Link text' },
			'results.image': {
				label: 'Image',
				hint: 'One you uploaded: open Images, then Copy URL in its menu.'
			},
			'results.alt': {
				label: 'Alt text',
				hint: 'What the image shows, for readers who can’t see it.'
			},
			labels: {
				label: 'Button words',
				hint: 'For a promotion not in English. Leave out to use the English ones.'
			},
			'labels.progress': {
				label: 'Question number',
				hint: 'For “Question {n} of {total}”. Keep {n} and {total}.'
			},
			'labels.back': { label: 'Back' },
			'labels.next': { label: 'Next' },
			'labels.finish': { label: 'Next, on the last question' },
			'labels.match': { label: 'Above the result' },
			'labels.restart': { label: 'Start over' }
		},
		starter: () => ({
			title: 'Which one suits you?',
			questions: [{ text: 'First question', answers: ['First answer', 'Second answer'] }],
			results: [
				{ title: 'First result', text: 'Why it suits them.', link: '', linkText: 'See it' },
				{ title: 'Second result', text: 'Why it suits them.', link: '', linkText: 'See it' }
			]
		}),
		properties: [
			{ name: '--quiz-color', note: 'the text' },
			{ name: '--quiz-muted', note: 'smaller, quieter text' },
			{ name: '--quiz-line', note: 'borders and the rest of the bar' },
			{ name: '--quiz-accent', note: 'the bar, chosen answer and buttons' },
			{ name: '--quiz-on-accent', note: 'text on the buttons' },
			{ name: '--quiz-soft', note: 'behind the chosen answer and the result' },
			{ name: '--quiz-radius', note: 'corners' },
			{ name: '--quiz-font', note: 'all its text' }
		],
		parts: [
			{ name: 'heading', note: 'the title' },
			{ name: 'progress', note: 'the bar' },
			{ name: 'question', note: 'a question and its answers' },
			{ name: 'answer', note: 'one row' },
			{ name: 'back', note: 'the Back button' },
			{ name: 'next', note: 'the Next button' },
			{ name: 'result', note: 'the result' },
			{ name: 'image', note: 'its image' },
			{ name: 'link', note: 'its link' },
			{ name: 'restart', note: 'the Start over button' }
		],
		events: [
			{ name: 'started', note: 'the reader gave their first answer, once' },
			{ name: 'finished', note: 'the reader saw a result, once; never which' }
		],
		css: 'unicorn-slot {\n  --quiz-accent: #92400e;\n  --quiz-soft: #eae0cd;\n  --quiz-radius: 0;\n}',
		staticVersion: 'Show every result with its text and an ordinary link.'
	},
	'before-after': {
		title: 'Before and after',
		summary: 'Two pictures in one frame, split by a line readers drag.',
		fields: {
			title: {
				label: 'Title',
				hint: 'Above the pictures, and what screen readers call the slider.'
			},
			before: {
				label: 'Before',
				hint: 'On the left. Take both pictures from the same spot, in the same shape.'
			},
			'before.image': {
				label: 'Image',
				hint: 'One you uploaded: open Images, then Copy URL in its menu.'
			},
			'before.alt': {
				label: 'Alt text',
				hint: 'What the image shows, for readers who can’t see it.'
			},
			'before.label': { label: 'Label', hint: 'In the corner. “Before” if left out.' },
			after: { label: 'After', hint: 'On the right.' },
			'after.image': {
				label: 'Image',
				hint: 'One you uploaded: open Images, then Copy URL in its menu.'
			},
			'after.alt': {
				label: 'Alt text',
				hint: 'What the image shows, for readers who can’t see it.'
			},
			'after.label': { label: 'Label', hint: 'In the corner. “After” if left out.' },
			aspect: { label: 'Image shape' },
			start: { label: 'Line starts at', hint: 'Percent from the left. 50 if left out.' }
		},
		starter: () => ({
			title: 'See the difference',
			before: { image: '', alt: '' },
			after: { image: '', alt: '' }
		}),
		properties: [
			{ name: '--compare-color', note: 'the title' },
			{ name: '--compare-accent', note: 'the handle' },
			{ name: '--compare-on-accent', note: 'the arrows on it' },
			{ name: '--compare-radius', note: 'corners' },
			{ name: '--compare-font', note: 'all its text' }
		],
		parts: [
			{ name: 'heading', note: 'the title' },
			{ name: 'image', note: 'either picture' },
			{ name: 'label', note: 'the label on each picture' },
			{ name: 'divider', note: 'the line' },
			{ name: 'handle', note: 'the round handle' }
		],
		events: [{ name: 'compared', note: 'the reader moved the line, once; never how far' }],
		css: 'unicorn-slot {\n  --compare-accent: #92400e;\n  --compare-radius: 0;\n}',
		staticVersion: 'Show both pictures, one above the other, each with its label.'
	}
};

/** The general notes under "For designers", for every component. */
export const designerNotes: readonly { label: string; text: string }[] = [
	{
		label: 'Only approved components',
		text: 'You place components Unicorn Email has reviewed and set their props. No script you write ever runs.'
	},
	{
		label: 'Slots',
		text: 'Each component goes where an empty <unicorn-slot></unicorn-slot> is in your HTML, in order: the first component in the first slot. A slot keeps no attributes or content.'
	},
	{
		label: 'The static version',
		text: 'Required before you publish. Readers see it with script off, when interactive promotions are switched off, or when a component is withdrawn.'
	},
	{
		label: 'Styling',
		text: 'Your CSS can’t reach inside a component. Style it from the slot with its custom properties and ::part() names.'
	},
	{
		label: 'Reduced motion',
		text: 'Each component calms its own motion for readers who ask. Preview it with the Reduced motion switch.'
	},
	{
		label: 'What’s reported',
		text: 'Only the events a component lists, by name. Never what a reader typed or chose.'
	}
];
