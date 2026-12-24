// before-after@1.0.0 (issue 280; design 32, option 1): two pictures of the same thing in one
// frame, split by a line with a round handle that the reader drags, a label in the corner of each.
//
// - The reader drags anywhere on the picture, or taps to bring the line there. A finger moving up
//   or down still scrolls the promotion, and never moves the line (`touch-action: pan-y`, and a
//   touch counts only once it goes sideways or lifts where it landed).
// - For the keyboard and screen readers it is the browser's own range input, laid unseen over the
//   frame and named by the title. The arrow keys move it by 5, since the browser's 1 would take
//   fifty presses to reach an end; Page Up, Page Down, Home and End are the browser's own. It says
//   how much of each picture shows. The pointer is handled here rather than by the input, because
//   some phones move a range input only by its thumb.
// - Before is always on the left and after on the right, in either reading direction.
// - The first time the reader moves the line it reports `compared`, once. How far is never sent:
//   the bridge carries only the event's name (T7). Both images always load.
// - Nothing moves by itself: the line only follows the reader, so reduced motion changes nothing.
// - Designers style it from their CSS with custom properties, which inherit into the shadow root
//   from the slot, and with `::part()`:
//     --compare-color, --compare-accent, --compare-on-accent, --compare-radius, --compare-font;
//     parts heading, image, label, divider, handle.
import type { Component } from './mount';

export type BeforeAfterSide = { image: string; alt: string; label?: string };

export type BeforeAfterProps = {
	title: string;
	before: BeforeAfterSide;
	after: BeforeAfterSide;
	aspect?: 'landscape' | 'square' | 'portrait';
	/** How much of the before picture shows at first, in percent. */
	start?: number;
};

const aspects = { landscape: '4 / 3', square: '1 / 1', portrait: '4 / 5' } as const;

/** How far a finger may stray and still be a tap, and must go sideways to be a drag, in pixels. */
const slop = 6;

const style = `
:host { display: block; }
.compare { color: var(--compare-color, inherit); font: var(--compare-font, inherit); text-align: start; }
.heading { margin: 0 0 0.6667em; font-size: 1.125em; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
.frame {
	position: relative;
	aspect-ratio: var(--aspect);
	overflow: hidden;
	border-radius: var(--compare-radius, 0.5em);
	background: rgb(0 0 0 / 0.06);
	cursor: ew-resize;
	touch-action: pan-y;
	-webkit-user-select: none;
	user-select: none;
	-webkit-touch-callout: none;
}
.frame:has(.range:focus-visible) { outline: 2px solid var(--compare-accent, currentColor); outline-offset: 2px; }
.side { position: absolute; inset: 0; }
.before { clip-path: inset(0 calc(100% - var(--at)) 0 0); }
.after { clip-path: inset(0 0 0 var(--at)); }
.image { display: block; width: 100%; height: 100%; object-fit: cover; }
.label {
	position: absolute;
	bottom: 1em;
	box-sizing: border-box;
	max-width: calc(50% - 2em);
	padding: 0.3333em 0.8333em;
	border-radius: var(--compare-radius, 999px);
	background: #fff;
	color: #1c1917;
	font-size: 0.75em;
	font-weight: 500;
	line-height: 1.4;
	overflow-wrap: anywhere;
}
.before .label { left: 1em; }
.after .label { right: 1em; }
.divider {
	position: absolute;
	top: 0;
	bottom: 0;
	left: var(--at);
	width: 2px;
	margin-left: -1px;
	background: #fff;
	box-shadow: 0 0 4px rgb(0 0 0 / 0.4);
	pointer-events: none;
}
.handle {
	position: absolute;
	top: 50%;
	left: var(--at);
	display: grid;
	place-items: center;
	box-sizing: border-box;
	width: 44px;
	height: 44px;
	margin: -22px 0 0 -22px;
	border: 2px solid #fff;
	border-radius: 999px;
	background: var(--compare-accent, #1c1917);
	color: var(--compare-on-accent, #fff);
	box-shadow: 0 2px 6px rgb(0 0 0 / 0.3);
	pointer-events: none;
}
.handle svg { width: 20px; height: 20px; }
.range { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; pointer-events: none; }
`;

const svg = 'http://www.w3.org/2000/svg';

/** Two arrowheads pointing apart. */
function arrows() {
	const icon = document.createElementNS(svg, 'svg');
	icon.setAttribute('viewBox', '0 0 24 24');
	const line = document.createElementNS(svg, 'path');
	line.setAttribute('d', 'm9 7-5 5 5 5m6-10 5 5-5 5');
	line.setAttribute('fill', 'none');
	line.setAttribute('stroke', 'currentColor');
	line.setAttribute('stroke-width', '2');
	line.setAttribute('stroke-linecap', 'round');
	line.setAttribute('stroke-linejoin', 'round');
	icon.append(line);
	return icon;
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, part?: string) {
	const node = document.createElement(tag);
	node.className = className;
	if (part !== undefined) node.setAttribute('part', part);
	return node;
}

export const beforeAfter: Component = {
	mount(root, props, { report }) {
		const { title, before, after, aspect = 'landscape', start = 50 } = props as BeforeAfterProps;
		const names = { before: before.label ?? 'Before', after: after.label ?? 'After' };

		const sheet = document.createElement('style');
		sheet.textContent = style;
		const section = element('section', 'compare');
		section.setAttribute('aria-labelledby', 'heading');
		const heading = element('h2', 'heading', 'heading');
		heading.id = 'heading';
		heading.textContent = title;
		const frame = element('div', 'frame');
		frame.style.setProperty('--aspect', aspects[aspect]);

		const picture = (side: 'before' | 'after', { image: src, alt }: BeforeAfterSide) => {
			const box = element('div', `side ${side}`);
			const image = element('img', 'image', 'image');
			image.alt = alt;
			image.draggable = false;
			image.decoding = 'async';
			image.src = src;
			// The slider says both names with every move, so the labels would only repeat them.
			const label = element('span', 'label', 'label');
			label.setAttribute('aria-hidden', 'true');
			label.textContent = names[side];
			box.append(image, label);
			return box;
		};
		const divider = element('span', 'divider', 'divider');
		divider.setAttribute('aria-hidden', 'true');
		const handle = element('span', 'handle', 'handle');
		handle.setAttribute('aria-hidden', 'true');
		handle.append(arrows());
		const range = element('input', 'range');
		range.type = 'range';
		range.dir = 'ltr';
		range.min = '0';
		range.max = '100';
		range.setAttribute('aria-labelledby', 'heading');
		frame.append(picture('before', before), picture('after', after), divider, handle, range);
		section.append(heading, frame);
		root.append(sheet, section);

		/** Puts the line `at` percent from the left, which is how much of the before picture shows. */
		const place = (at: number) => {
			frame.style.setProperty('--at', `${at}%`);
			const whole = Math.round(at);
			range.value = String(whole);
			range.setAttribute(
				'aria-valuetext',
				`${whole}% ${names.before}, ${100 - whole}% ${names.after}`
			);
		};
		let position = start;
		let compared = false;
		/** The reader moved the line. */
		const move = (to: number) => {
			const next = Math.min(100, Math.max(0, to));
			if (next === position) return;
			position = next;
			place(next);
			if (compared) return;
			compared = true;
			report('compared');
		};
		place(start);

		range.addEventListener('input', () => move(Number(range.value)));
		range.addEventListener('keydown', (event) => {
			if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
			let by: number;
			if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') by = -5;
			else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') by = 5;
			else return;
			event.preventDefault();
			move(Math.round(position) + by);
		});

		/** The pointer that is down on the frame, where it landed, and whether it moves the line yet. */
		let held: { id: number; x: number; y: number; dragging: boolean } | undefined;
		const follow = (event: PointerEvent) => {
			const box = frame.getBoundingClientRect();
			if (box.width > 0) move(((event.clientX - box.left) / box.width) * 100);
		};
		const drag = (pointer: NonNullable<typeof held>) => {
			pointer.dragging = true;
			// Follows the pointer past the frame's edges, so the line can reach both ends.
			frame.setPointerCapture(pointer.id);
		};
		frame.addEventListener('pointerdown', (event) => {
			if (!event.isPrimary || event.button !== 0) return;
			held = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
			if (event.pointerType === 'touch') return;
			drag(held);
			follow(event);
		});
		frame.addEventListener('pointermove', (event) => {
			if (held?.id !== event.pointerId) return;
			if (!held.dragging) {
				const across = Math.abs(event.clientX - held.x);
				if (across < slop || across <= Math.abs(event.clientY - held.y)) return;
				drag(held);
			}
			follow(event);
		});
		frame.addEventListener('pointerup', (event) => {
			if (held?.id !== event.pointerId) return;
			const { x, y, dragging } = held;
			held = undefined;
			const tapped =
				Math.abs(event.clientX - x) < slop && Math.abs(event.clientY - y) < slop && !dragging;
			if (tapped) follow(event);
		});
		// The browser took the touch over to scroll.
		frame.addEventListener('pointercancel', () => {
			held = undefined;
		});
		// So the arrow keys carry on from where a pointer left the line, without showing a focus ring.
		frame.addEventListener('click', () => {
			range.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
		});
	}
};
