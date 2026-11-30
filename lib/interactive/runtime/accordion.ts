// accordion@1.0.0 (issue 280; design 28, option 2): questions in separate rounded cards, each
// opening to show its answer. The open card takes a soft tint and its chevron turns.
//
// - Native `<details>` and `<summary>`: each question is a button the reader reaches with Tab and
//   opens with Enter or Space, and screen readers hear whether it is expanded. With a label, the
//   whole list is a region named by it.
// - Several answers can be open at once, unless `allowMultiple` is false: then opening one closes
//   the others. `openFirst` starts the first answer open.
// - Each answer is a `richText` prop: markup the promotion sanitizer cleaned when the promotion
//   was stored (threat model T2), parsed here in an inert template and moved into the card. The
//   frame's CSP runs no script in it. A link in an answer behaves like any link in the promotion's
//   HTML: the sanitizer gave it `rel="noopener noreferrer"`, and the frame's `<base>` opens it in
//   a new tab.
// - The first time the reader opens an answer it reports `expanded`, once. Which answer is never
//   sent: the bridge carries only the event's name (T7).
// - The chevron turns and the tint fades in; with reduced motion (the app's environment message
//   or the frame's own media query) both change at once. The answer always appears in place.
// - Designers style it from their CSS with custom properties, which inherit into the shadow root
//   from the slot, and with `::part()`:
//     --accordion-card-bg, --accordion-open-bg, --accordion-border, --accordion-radius,
//     --accordion-gap, --accordion-font; parts heading, item, summary, marker, body.
import type { Component } from './mount';

export type AccordionItem = { title: string; body: string };

export type AccordionProps = {
	label?: string;
	items: AccordionItem[];
	openFirst?: boolean;
	allowMultiple?: boolean;
};

const style = `
:host { display: block; }
.accordion {
	display: flex;
	flex-direction: column;
	gap: var(--accordion-gap, 0.5em);
	font: var(--accordion-font, inherit);
}
.heading { margin: 0 0 0.25em; font-size: 0.875em; font-weight: 500; }
.item {
	border: 1px solid var(--accordion-border, rgb(0 0 0 / 0.12));
	border-radius: var(--accordion-radius, 0.75rem);
	background: var(--accordion-card-bg, #fff);
	transition: background-color 200ms ease, border-color 200ms ease;
}
.item[open] { background: var(--accordion-open-bg, #fffbeb); }
.summary {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 1em;
	min-height: 2.75rem;
	box-sizing: border-box;
	padding: 0.875em 1em;
	font-size: 0.875em;
	font-weight: 500;
	text-align: start;
	list-style: none;
	cursor: pointer;
}
.summary::-webkit-details-marker { display: none; }
.summary::marker { content: ''; }
.marker {
	flex: none;
	width: 1em;
	height: 1em;
	opacity: 0.6;
	transition: transform 200ms ease;
}
.item[open] .marker { transform: rotate(180deg); }
.body {
	display: flex;
	flex-direction: column;
	gap: 0.5em;
	padding: 0 1em 1em;
	font-size: 0.875em;
	line-height: 1.6;
	overflow-wrap: anywhere;
}
.body > * { margin: 0; }
.body ul, .body ol { padding-inline-start: 1.25em; }
.body a { color: inherit; font-weight: 500; text-underline-offset: 4px; }
.body img { max-width: 100%; height: auto; }
.still .item, .still .marker { transition: none; }
@media (prefers-reduced-motion: reduce) {
	.item, .marker { transition: none; }
}
`;

const svg = 'http://www.w3.org/2000/svg';

/** A chevron pointing down (`M6 9l6 6 6-6`), drawn without markup. */
function chevron() {
	const icon = document.createElementNS(svg, 'svg');
	icon.setAttribute('viewBox', '0 0 24 24');
	icon.setAttribute('aria-hidden', 'true');
	icon.setAttribute('class', 'marker');
	icon.setAttribute('part', 'marker');
	const line = document.createElementNS(svg, 'path');
	line.setAttribute('d', 'M6 9l6 6 6-6');
	line.setAttribute('fill', 'none');
	line.setAttribute('stroke', 'currentColor');
	line.setAttribute('stroke-width', '2');
	line.setAttribute('stroke-linecap', 'round');
	line.setAttribute('stroke-linejoin', 'round');
	icon.append(line);
	return icon;
}

function element<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	className: string,
	part?: string,
	text?: string
) {
	const node = document.createElement(tag);
	node.className = className;
	if (part !== undefined) node.setAttribute('part', part);
	if (text !== undefined) node.textContent = text;
	return node;
}

/**
 * An answer's sanitized markup as nodes. Parsed in a template, whose content is inert: nothing in
 * it loads or runs until it is moved into the card, and by then the frame's CSP is in force.
 */
function richText(html: string) {
	const template = document.createElement('template');
	template.innerHTML = html;
	return template.content;
}

export const accordion: Component = {
	mount(root, props, { report, environment, onEnvironment }) {
		const { label, items, openFirst = false, allowMultiple = true } = props as AccordionProps;

		const sheet = document.createElement('style');
		sheet.textContent = style;
		const section = element(label === undefined ? 'div' : 'section', 'accordion');
		if (label !== undefined) {
			const heading = element('p', 'heading', 'heading', label);
			heading.id = 'heading';
			section.setAttribute('aria-labelledby', 'heading');
			section.append(heading);
		}

		/** Cards this code opened, whose toggle events aren't the reader's. */
		const ours = new WeakSet<HTMLDetailsElement>();
		let expanded = false;
		const cards = items.map((item, index) => {
			const card = element('details', 'item', 'item');
			const summary = element('summary', 'summary', 'summary');
			summary.append(element('span', 'title', undefined, item.title), chevron());
			const body = element('div', 'body', 'body');
			body.append(richText(item.body));
			card.append(summary, body);
			if (index === 0 && openFirst) {
				ours.add(card);
				card.open = true;
			}
			return card;
		});
		for (const card of cards) {
			card.addEventListener('toggle', () => {
				if (ours.has(card)) {
					ours.delete(card);
					return;
				}
				if (!card.open) return;
				if (!allowMultiple) {
					for (const other of cards) if (other !== card) other.open = false;
				}
				if (!expanded) {
					expanded = true;
					report('expanded');
				}
			});
		}
		section.append(...cards);
		root.append(sheet, section);

		const show = (reducedMotion: boolean) => section.classList.toggle('still', reducedMotion);
		show(environment().reducedMotion);
		onEnvironment((next) => show(next.reducedMotion));
	}
};
