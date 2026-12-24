// tabs@1.0.0 (issue 280; design 30, option 1): a few short panels sharing one space, one showing
// at a time, their names as plain words in one row over a hairline, with a firm line under the
// chosen one that slides to the next.
//
// - A real tab list: Tab reaches the chosen tab, the arrow keys, Home and End move between tabs
//   and show each one, and Tab again goes into the panel. The arrow keys follow the reading
//   direction. `label` names the list for screen readers and isn't shown.
// - Every panel sits in the same grid cell with only the chosen one visible, so the component is
//   always as tall as its longest panel and nothing below it moves. The others are
//   `visibility: hidden`, out of reach of the keyboard and screen readers.
// - With more tabs than fit, the row scrolls sideways and fades at whichever edge has more.
//   Choosing a tab near an edge brings it clear of the fade.
// - Each panel is a `richText` prop: markup the promotion sanitizer cleaned when the promotion
//   was stored (threat model T2), parsed here in an inert template and moved into the panel. The
//   frame's CSP runs no script in it. A link in a panel behaves like any link in the promotion's
//   HTML.
// - The first time the reader chooses another tab it reports `switched`, once. Which tab is never
//   sent: the bridge carries only the event's name (T7).
// - The line slides and the panel fades in; with reduced motion (the app's environment message or
//   the frame's own media query) both change at once. Nothing moves by itself.
// - Designers style it from their CSS with custom properties, which inherit into the shadow root
//   from the slot, and with `::part()`:
//     --tabs-color, --tabs-active-color, --tabs-line, --tabs-indicator, --tabs-gap, --tabs-font;
//     parts list, tab, indicator, panel.
import type { Component } from './mount';

export type TabsItem = { title: string; body: string };

export type TabsProps = { label: string; items: TabsItem[] };

/** How far the row's edges fade, and so how far from an edge a chosen tab is kept. */
const fade = 40;

const style = `
:host { display: block; }
.tabs {
	display: grid;
	grid-template-columns: minmax(0, 1fr);
	gap: 1em;
	font: var(--tabs-font, inherit);
}
.row {
	--start: #000;
	--end: #000;
	border-bottom: 1px solid var(--tabs-line, rgb(0 0 0 / 0.12));
	-webkit-mask-image: linear-gradient(to right, var(--start), #000 ${fade}px, #000 calc(100% - ${fade}px), var(--end));
	mask-image: linear-gradient(to right, var(--start), #000 ${fade}px, #000 calc(100% - ${fade}px), var(--end));
}
.row.before { --start: transparent; }
.row.after { --end: transparent; }
.list {
	position: relative;
	display: flex;
	gap: var(--tabs-gap, 1.5em);
	overflow-x: auto;
	overscroll-behavior-x: contain;
	scrollbar-width: none;
}
.list::-webkit-scrollbar { display: none; }
.tab {
	display: inline-flex;
	flex: none;
	flex-direction: column;
	justify-content: center;
	min-height: 2.75rem;
	padding: 0;
	border: 0;
	background: none;
	color: var(--tabs-color, color-mix(in srgb, currentColor 70%, transparent));
	font: inherit;
	font-size: 0.875em;
	white-space: nowrap;
	cursor: pointer;
	transition: color 150ms ease;
}
/* The name again in the chosen tab's weight, unseen, so the row doesn't shift when it's chosen. */
.tab::after {
	content: attr(data-title);
	height: 0;
	overflow: hidden;
	visibility: hidden;
	font-weight: 500;
}
.tab:hover, .tab[aria-selected='true'] { color: var(--tabs-active-color, inherit); }
.tab[aria-selected='true'] { font-weight: 500; }
.tab:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
.indicator {
	position: absolute;
	bottom: 0;
	left: 0;
	height: 2px;
	background: var(--tabs-indicator, currentColor);
}
.chosen .indicator { transition: left 200ms ease-out, width 200ms ease-out; }
.panels { display: grid; grid-template-columns: minmax(0, 1fr); }
.panel {
	grid-area: 1 / 1;
	display: flex;
	flex-direction: column;
	gap: 0.5em;
	font-size: 0.875em;
	line-height: 1.6;
	overflow-wrap: anywhere;
	transition: opacity 150ms ease;
}
.panel.off { visibility: hidden; opacity: 0; }
.panel:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }
.panel > * { margin: 0; }
.panel ul, .panel ol { padding-inline-start: 1.25em; }
.panel a { color: inherit; font-weight: 500; text-underline-offset: 4px; }
.panel img { max-width: 100%; height: auto; }
.still .tab, .still .indicator, .still .panel { transition: none; }
@media (prefers-reduced-motion: reduce) {
	.tab, .chosen .indicator, .panel { transition: none; }
}
`;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, part?: string) {
	const node = document.createElement(tag);
	node.className = className;
	if (part !== undefined) node.setAttribute('part', part);
	return node;
}

/**
 * A panel's sanitized markup as nodes. Parsed in a template, whose content is inert: nothing in
 * it loads or runs until it is moved into the panel, and by then the frame's CSP is in force.
 */
function richText(html: string) {
	const template = document.createElement('template');
	template.innerHTML = html;
	return template.content;
}

export const tabs: Component = {
	mount(root, props, { report, environment, onEnvironment }) {
		const { label, items } = props as TabsProps;

		const sheet = document.createElement('style');
		sheet.textContent = style;
		const section = element('div', 'tabs');
		const row = element('div', 'row');
		const list = element('div', 'list', 'list');
		list.setAttribute('role', 'tablist');
		list.setAttribute('aria-label', label);
		const panels = element('div', 'panels');

		const pairs = items.map((item, index) => {
			const tab = element('button', 'tab', 'tab');
			tab.type = 'button';
			tab.id = `tab-${index}`;
			tab.textContent = item.title;
			tab.dataset.title = item.title;
			tab.setAttribute('role', 'tab');
			tab.setAttribute('aria-controls', `panel-${index}`);
			const panel = element('div', 'panel', 'panel');
			panel.id = `panel-${index}`;
			panel.tabIndex = 0;
			panel.setAttribute('role', 'tabpanel');
			panel.setAttribute('aria-labelledby', tab.id);
			panel.append(richText(item.body));
			list.append(tab);
			panels.append(panel);
			return { tab, panel };
		});
		const indicator = element('span', 'indicator', 'indicator');
		indicator.setAttribute('aria-hidden', 'true');
		list.append(indicator);
		row.append(list);
		section.append(row, panels);
		root.append(sheet, section);

		const media =
			typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined;
		let reduced = false;
		const show = (reducedMotion: boolean) => {
			reduced = reducedMotion;
			section.classList.toggle('still', reducedMotion);
		};
		show(environment().reducedMotion);
		onEnvironment((next) => show(next.reducedMotion));

		let active = 0;
		let switched = false;

		/** Puts the line under the chosen tab, and fades the edges with more tabs past them. */
		const place = () => {
			const { tab } = pairs[active];
			indicator.style.left = `${tab.offsetLeft}px`;
			indicator.style.width = `${tab.offsetWidth}px`;
			edges();
		};
		const edges = () => {
			// Measured, not read from scrollLeft, whose sign depends on the reading direction.
			const view = list.getBoundingClientRect();
			const starts = pairs.map(({ tab }) => tab.getBoundingClientRect());
			row.classList.toggle('before', Math.min(...starts.map((r) => r.left)) < view.left - 1);
			row.classList.toggle('after', Math.max(...starts.map((r) => r.right)) > view.right + 1);
		};
		/** Marks tab `index` as chosen and shows its panel. */
		const select = (index: number) => {
			active = index;
			pairs.forEach(({ tab, panel }, i) => {
				tab.setAttribute('aria-selected', String(i === index));
				tab.tabIndex = i === index ? 0 : -1;
				panel.classList.toggle('off', i !== index);
			});
			place();
		};
		/** The reader chose tab `index`: by pointer, or by moving to it with the keyboard. */
		const choose = (index: number) => {
			if (index === active) return;
			section.classList.add('chosen');
			select(index);
			const view = list.getBoundingClientRect();
			const tab = pairs[index].tab.getBoundingClientRect();
			const past = Math.max(0, tab.right + fade - view.right);
			const short = Math.min(0, tab.left - fade - view.left);
			if (past !== 0 || short !== 0) {
				const still = reduced || media?.matches === true;
				list.scrollBy({ left: short || past, behavior: still ? 'auto' : 'smooth' });
			}
			if (!switched) {
				switched = true;
				report('switched');
			}
		};

		pairs.forEach(({ tab }, index) => tab.addEventListener('click', () => choose(index)));
		list.addEventListener('keydown', (event) => {
			if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
			const forward = getComputedStyle(list).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
			const back = forward === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
			const last = pairs.length - 1;
			let to: number;
			if (event.key === forward) to = active === last ? 0 : active + 1;
			else if (event.key === back) to = active === 0 ? last : active - 1;
			else if (event.key === 'Home') to = 0;
			else if (event.key === 'End') to = last;
			else return;
			event.preventDefault();
			pairs[to].tab.focus();
			choose(to);
		});
		list.addEventListener('scroll', edges, { passive: true });

		select(0);
		// Widths aren't known until layout, and change with the pane and as the font loads.
		if (typeof ResizeObserver === 'function') {
			const observer = new ResizeObserver(place);
			observer.observe(list);
			for (const { tab } of pairs) observer.observe(tab);
		}
	}
};
