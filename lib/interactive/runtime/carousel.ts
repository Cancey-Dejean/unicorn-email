// carousel@1.0.0 (issue 76; design 27, option 2): a row of cards the reader swipes or scrolls,
// the next card peeking in at the edge, each with an image, a title, an optional caption and an
// optional link. Round arrows beside the label above the row move it one card at a time.
//
// - It never moves by itself. The row is the browser's own scroll with snap points, so swiping
//   feels like the reader's phone; the arrows glide the row, or jump with reduced motion (the
//   app's environment message or the frame's own media query).
// - The card nearest the start of the row is the current one, and at the end of the row the last
//   card is. After the reader moves, a polite announcement says which card that is. Moving past
//   the first card reports `browsed` once.
// - A card's link is a button that asks the app to open it, through the bridge, in a new tab; the
//   app opens it only while the reader's click is still active. Opening one reports `opened`. It
//   is not an `<a href>`, so the frame never opens a tab itself.
// - Images come only from the URLs in the props, which the frame's CSP limits to the asset route
//   and `data:`. They load lazily and keep their alt text.
// - Designers style it from their CSS with custom properties, which inherit into the shadow root
//   from the slot, and with `::part()`:
//     --carousel-card-bg, --carousel-control-bg, --carousel-control-fg, --carousel-radius,
//     --carousel-gap, --carousel-font; parts heading, previous, next, slide, image, title,
//     caption, link.
import type { Component } from './mount';

export type CarouselSlide = {
	image: string;
	alt: string;
	title: string;
	caption?: string;
	link?: string;
	linkText?: string;
};

export type CarouselProps = {
	label: string;
	slides: CarouselSlide[];
	aspect?: 'landscape' | 'square' | 'portrait';
	perView?: 'one' | 'two';
};

const aspects = { landscape: '4 / 3', square: '1 / 1', portrait: '4 / 5' } as const;

const style = `
:host { display: block; }
.carousel {
	display: flex;
	flex-direction: column;
	gap: 0.75em;
	font: var(--carousel-font, inherit);
}
.bar { display: flex; align-items: center; justify-content: space-between; gap: 0.75em; }
.heading { margin: 0; font-size: 0.875em; font-weight: 500; }
.controls { display: flex; gap: 0.5em; }
.control {
	display: grid;
	place-items: center;
	width: 2em;
	height: 2em;
	padding: 0;
	border: 1px solid rgb(0 0 0 / 0.15);
	border-radius: var(--carousel-radius, 999px);
	background: var(--carousel-control-bg, #fff);
	color: var(--carousel-control-fg, #1c1917);
	cursor: pointer;
}
.control:disabled { opacity: 0.4; cursor: default; }
.control svg { width: 1em; height: 1em; }
.row {
	container-type: inline-size;
	display: flex;
	gap: var(--carousel-gap, 0.75em);
	margin: 0;
	padding: 0 0 0.25em;
	list-style: none;
	overflow-x: auto;
	overscroll-behavior-x: contain;
	scroll-snap-type: x mandatory;
	scrollbar-width: none;
}
.row::-webkit-scrollbar { display: none; }
.slide {
	display: flex;
	flex: 0 0 72%;
	flex-direction: column;
	overflow: hidden;
	scroll-snap-align: start;
	border: 1px solid rgb(0 0 0 / 0.1);
	border-radius: var(--carousel-radius, 0.75rem);
	background: var(--carousel-card-bg, #fafaf9);
}
@container (min-width: 480px) {
	.two .slide { flex-basis: 44%; }
}
.image {
	display: block;
	width: 100%;
	aspect-ratio: var(--aspect);
	object-fit: cover;
	background: rgb(0 0 0 / 0.05);
}
.text { display: flex; flex: 1; flex-direction: column; gap: 0.25em; padding: 0.75em; text-align: start; }
.title { margin: 0; font-size: 0.875em; font-weight: 500; }
.caption { margin: 0; font-size: 0.75em; opacity: 0.75; }
.link {
	align-self: flex-start;
	margin-top: auto;
	padding: 0.5em 0 0;
	border: 0;
	background: none;
	color: inherit;
	font: inherit;
	font-size: 0.75em;
	font-weight: 500;
	text-decoration: underline;
	text-underline-offset: 4px;
	cursor: pointer;
}
.title.link { margin-top: 0; padding: 0; font-size: 0.875em; }
.announce {
	position: absolute;
	width: 1px;
	height: 1px;
	overflow: hidden;
	clip-path: inset(50%);
	white-space: nowrap;
}
`;

const svg = 'http://www.w3.org/2000/svg';

/** A chevron pointing back (`M15 6l-6 6 6 6`) or on (`M9 6l6 6-6 6`), drawn without markup. */
function chevron(path: string) {
	const icon = document.createElementNS(svg, 'svg');
	icon.setAttribute('viewBox', '0 0 24 24');
	icon.setAttribute('aria-hidden', 'true');
	const line = document.createElementNS(svg, 'path');
	line.setAttribute('d', path);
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

export const carousel: Component = {
	mount(root, props, { report, navigate, environment, onEnvironment }) {
		const { label, slides, aspect = 'landscape', perView = 'one' } = props as CarouselProps;

		const sheet = document.createElement('style');
		sheet.textContent = style;
		const section = element('section', perView === 'two' ? 'carousel two' : 'carousel');
		section.setAttribute('aria-roledescription', 'carousel');
		section.style.setProperty('--aspect', aspects[aspect]);
		const bar = element('div', 'bar');
		const heading = element('p', 'heading', 'heading', label);
		heading.id = 'heading';
		section.setAttribute('aria-labelledby', 'heading');
		const controls = element('div', 'controls');
		const previous = element('button', 'control', 'previous');
		previous.type = 'button';
		previous.setAttribute('aria-label', 'Previous slide');
		previous.append(chevron('M15 6l-6 6 6 6'));
		const next = element('button', 'control', 'next');
		next.type = 'button';
		next.setAttribute('aria-label', 'Next slide');
		next.append(chevron('M9 6l6 6-6 6'));
		controls.append(previous, next);
		bar.append(heading, controls);

		const row = element('ul', 'row');
		const cards = slides.map((slide) => {
			const card = element('li', 'slide', 'slide');
			const image = element('img', 'image', 'image');
			image.alt = slide.alt;
			image.loading = 'lazy';
			image.decoding = 'async';
			image.src = slide.image;
			const text = element('div', 'text');
			const open = (button: HTMLButtonElement, url: string) =>
				button.addEventListener('click', () => {
					report('opened');
					navigate(url);
				});
			// With a link but no link text, the title is the link.
			if (slide.link !== undefined && slide.linkText === undefined) {
				const title = element('button', 'title link', 'title', slide.title);
				title.type = 'button';
				open(title, slide.link);
				text.append(title);
			} else {
				text.append(element('p', 'title', 'title', slide.title));
			}
			if (slide.caption !== undefined)
				text.append(element('p', 'caption', 'caption', slide.caption));
			if (slide.link !== undefined && slide.linkText !== undefined) {
				const link = element('button', 'link', 'link', slide.linkText);
				link.type = 'button';
				open(link, slide.link);
				text.append(link);
			}
			card.append(image, text);
			row.append(card);
			return card;
		});
		const announce = element('p', 'announce');
		announce.setAttribute('aria-live', 'polite');
		section.append(bar, row, announce);
		root.append(sheet, section);

		const media =
			typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined;
		let reduced = environment().reducedMotion;
		onEnvironment((next) => (reduced = next.reducedMotion));
		const still = () => reduced || media?.matches === true;

		/** How far apart the cards' starts are: one card and the gap after it. */
		const stepWidth = () =>
			cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : row.clientWidth;
		const atStart = () => row.scrollLeft <= 1;
		const atEnd = () => row.scrollLeft >= row.scrollWidth - row.clientWidth - 1;
		/** The card nearest the start of the row, or the last one at the end of the row. */
		const current = () =>
			atEnd()
				? cards.length - 1
				: Math.min(cards.length - 1, Math.round(row.scrollLeft / stepWidth()));

		let shown = 0;
		let moved = false;
		const update = () => {
			previous.disabled = atStart();
			next.disabled = atEnd();
			const now = current();
			if (now === shown) return;
			shown = now;
			if (now > 0 && !moved) {
				moved = true;
				report('browsed');
			}
		};
		// Announced once the row has settled, so a swipe across three cards says one thing.
		let settle: ReturnType<typeof setTimeout> | undefined;
		row.addEventListener(
			'scroll',
			() => {
				update();
				if (settle !== undefined) clearTimeout(settle);
				settle = setTimeout(() => {
					announce.textContent = `${shown + 1} of ${cards.length}: ${slides[shown].title}`;
				}, 200);
			},
			{ passive: true }
		);
		const step = (direction: 1 | -1) =>
			row.scrollBy({ left: direction * stepWidth(), behavior: still() ? 'auto' : 'smooth' });
		previous.addEventListener('click', () => step(-1));
		next.addEventListener('click', () => step(1));

		update();
		// The row's width isn't known until layout; with every card in view there's nothing to scroll.
		if (typeof ResizeObserver === 'function') new ResizeObserver(update).observe(row);
	}
};
