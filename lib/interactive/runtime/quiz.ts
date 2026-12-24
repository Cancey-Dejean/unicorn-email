// quiz@1.0.0 (issue 280; design 31, option 1): a few multiple-choice questions, one at a time,
// that match the reader to one of a few results. Answers are full-width rows, with a bar in
// segments above them and Back and Next under them.
//
// - Answers go by position: the first answer of every question points to the first result, the
//   second to the second. The result chosen most often wins; in a tie, the one whose answer came
//   earliest. An answer past the last result has nothing to point to, so it isn't shown.
// - Each question is a group of the browser's own radio buttons in a `<fieldset>`, so the arrow
//   keys choose. Nothing moves on until the reader presses Next. The next question, and then the
//   result, takes focus, so it is read out. Back keeps every answer.
// - Every question and every result sits in the same grid cell with only the current one visible,
//   so the quiz is always as tall as its tallest step and nothing below it moves. The others are
//   `visibility: hidden`, out of reach of the keyboard and screen readers.
// - It never sends the answers or the result. It reports `started` with the first answer and
//   `finished` with the first result, once each, and the bridge carries only those names (T7). If
//   the reader opens their result's link, its address goes to the app to open, so a site with a
//   link of its own for each result can tell which one they got.
//   Every result's image is loaded alongside the others, never just the matched one, so an image
//   request can't tell which result a reader got.
// - A result's link is a button that asks the app to open it, through the bridge, in a new tab, as
//   in the carousel. It is not an `<a href>`, so the frame never opens a tab itself.
// - Questions fade from one to the next and the bar fills; with reduced motion (the app's
//   environment message or the frame's own media query) both change at once.
// - Designers style it from their CSS with custom properties, which inherit into the shadow root
//   from the slot, and with `::part()`:
//     --quiz-color, --quiz-muted, --quiz-line, --quiz-accent, --quiz-on-accent, --quiz-soft,
//     --quiz-radius, --quiz-font;
//     parts heading, progress, question, answer, back, next, result, image, link, restart.
import type { Component } from './mount';

export type QuizQuestion = { text: string; answers: string[] };

export type QuizResult = {
	title: string;
	text: string;
	link: string;
	linkText: string;
	image?: string;
	alt?: string;
};

export type QuizLabels = {
	/** `{n}` is the question's number and `{total}` how many there are. */
	progress: string;
	back: string;
	next: string;
	finish: string;
	match: string;
	restart: string;
};

export type QuizProps = {
	title: string;
	questions: QuizQuestion[];
	results: QuizResult[];
	labels?: QuizLabels;
};

const english: QuizLabels = {
	progress: 'Question {n} of {total}',
	back: 'Back',
	next: 'Next',
	finish: 'See your match',
	match: 'Your match',
	restart: 'Start over'
};

const style = `
:host { display: block; }
.quiz {
	--muted: var(--quiz-muted, color-mix(in srgb, currentColor 75%, transparent));
	--line: var(--quiz-line, color-mix(in srgb, currentColor 25%, transparent));
	--accent: var(--quiz-accent, #1c1917);
	--on-accent: var(--quiz-on-accent, #fff);
	--soft: var(--quiz-soft, rgb(0 0 0 / 0.04));
	--radius: var(--quiz-radius, 0.5em);
	container-type: inline-size;
	color: var(--quiz-color, inherit);
	font: var(--quiz-font, inherit);
	text-align: start;
}
.heading { margin: 0 0 0.75em; font-size: 1.125em; font-weight: 600; line-height: 1.4; }
.progress { display: flex; gap: 0.375em; margin-bottom: 1em; }
.segment {
	flex: 1;
	height: 4px;
	border-radius: 999px;
	background: var(--line);
	transition: background-color 200ms ease;
}
.segment.done { background: var(--accent); }
.steps { display: grid; grid-template-columns: minmax(0, 1fr); }
.step {
	grid-area: 1 / 1;
	display: flex;
	flex-direction: column;
	min-width: 0;
	overflow-wrap: anywhere;
	transition: opacity 200ms ease;
}
.step.off { visibility: hidden; opacity: 0; }
.question { min-width: 0; margin: 0; padding: 0; border: 0; }
.question legend { width: 100%; padding: 0; margin-bottom: 0.75em; }
.ask { margin: 0; font-size: 1em; font-weight: 500; line-height: 1.5; outline: none; }
.count { display: block; margin-bottom: 0.25em; color: var(--muted); font-size: 0.75em; font-weight: 400; }
.answer {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 0.75em;
	box-sizing: border-box;
	min-height: 3.4286em;
	margin-top: 0.5714em;
	padding: 0.7143em 1.1429em;
	border: 1px solid var(--line);
	border-radius: var(--radius);
	font-size: 0.875em;
	line-height: 1.4;
	cursor: pointer;
	transition: border-color 150ms ease, background-color 150ms ease;
}
.answer input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.answer:has(:checked) { border-color: var(--accent); background: var(--soft); font-weight: 500; }
.answer:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
@media (hover: hover) { .answer:hover { border-color: var(--accent); } }
.mark {
	display: grid;
	flex: none;
	place-items: center;
	box-sizing: border-box;
	width: 1.25rem;
	height: 1.25rem;
	border: 1px solid var(--line);
	border-radius: 999px;
}
.mark svg { width: 0.75rem; height: 0.75rem; opacity: 0; }
:checked ~ .mark { border-color: var(--accent); background: var(--accent); color: var(--on-accent); }
:checked ~ .mark svg { opacity: 1; }
.moves { display: flex; align-items: center; gap: 1em; margin-top: auto; padding-top: 1em; }
button { min-height: 2.75rem; font: inherit; font-size: 0.875em; font-weight: 500; cursor: pointer; }
button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.solid {
	padding: 0.5em 1.25em;
	border: 1px solid transparent;
	border-radius: var(--radius);
	background: var(--accent);
	color: var(--on-accent);
}
.solid:disabled { background: var(--soft); color: var(--muted); cursor: not-allowed; }
.next { margin-inline-start: auto; }
.quiet {
	padding: 0;
	border: 0;
	background: none;
	color: inherit;
	text-decoration: underline;
	text-underline-offset: 4px;
}
.result {
	display: flex;
	flex: 1;
	flex-direction: column;
	gap: 1em;
	padding: 1em;
	border-radius: var(--radius);
	background: var(--soft);
}
.picture { position: relative; flex: 1 0 auto; aspect-ratio: 16 / 9; }
.image {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
	border-radius: var(--radius);
	object-fit: cover;
}
.text { display: flex; flex-direction: column; align-items: flex-start; min-width: 0; }
.match { margin: 0; color: var(--muted); font-size: 0.75em; font-weight: 500; }
.name { margin: 0.25em 0 0; font-size: 1.125em; font-weight: 600; line-height: 1.4; outline: none; }
.about { margin: 0.4286em 0 0; color: var(--muted); font-size: 0.875em; line-height: 1.6; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1em; margin-top: 0.75em; }
@container (min-width: 440px) {
	.result { flex-direction: row; gap: 1.25em; }
	.picture { flex: 1; min-height: 9em; max-width: 13em; aspect-ratio: auto; }
	.text { flex: 1; justify-content: center; }
}
.still .segment, .still .step, .still .answer { transition: none; }
@media (prefers-reduced-motion: reduce) {
	.segment, .step, .answer { transition: none; }
}
`;

const svg = 'http://www.w3.org/2000/svg';

function tick() {
	const icon = document.createElementNS(svg, 'svg');
	icon.setAttribute('viewBox', '0 0 24 24');
	const line = document.createElementNS(svg, 'path');
	line.setAttribute('d', 'M20 6L9 17l-5-5');
	line.setAttribute('fill', 'none');
	line.setAttribute('stroke', 'currentColor');
	line.setAttribute('stroke-width', '3');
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

function button(className: string, part: string, text: string, onClick: () => void) {
	const node = element('button', className, part, text);
	node.type = 'button';
	node.addEventListener('click', onClick);
	return node;
}

/** The result chosen most often, or in a tie the one whose answer came earliest. */
function match(answers: readonly number[]) {
	const votes = (result: number) => answers.filter((answer) => answer === result).length;
	return answers.reduce((best, answer) => (votes(answer) > votes(best) ? answer : best));
}

export const quiz: Component = {
	mount(root, props, { report, navigate, environment, onEnvironment }) {
		const { title, questions, results, labels = english } = props as QuizProps;

		const sheet = document.createElement('style');
		sheet.textContent = style;
		const section = element('section', 'quiz');
		section.setAttribute('aria-labelledby', 'heading');
		const heading = element('h2', 'heading', 'heading', title);
		heading.id = 'heading';
		// Each question says its number, so the bar would only repeat it.
		const progress = element('div', 'progress', 'progress');
		progress.setAttribute('aria-hidden', 'true');
		const segments = questions.map(() => element('span', 'segment'));
		progress.append(...segments);
		const steps = element('div', 'steps');

		const reported = new Set<string>();
		const once = (event: string) => {
			if (reported.has(event)) return;
			reported.add(event);
			report(event);
		};

		/** The answer chosen for each question, by position. */
		const answers = questions.map((): number | undefined => undefined);

		const asked = questions.map((question, index) => {
			const step = element('div', 'step');
			const group = element('fieldset', 'question', 'question');
			const legend = element('legend', '');
			const ask = element('h3', 'ask');
			ask.tabIndex = -1;
			const count = labels.progress
				.replace('{n}', String(index + 1))
				.replace('{total}', String(questions.length));
			ask.append(element('span', 'count', undefined, count), question.text);
			legend.append(ask);
			group.append(legend);
			const radios = question.answers.slice(0, results.length).map((text, choice) => {
				const row = element('label', 'answer', 'answer');
				const radio = element('input', '');
				radio.type = 'radio';
				radio.name = `question-${index}`;
				radio.addEventListener('change', () => {
					answers[index] = choice;
					next.disabled = false;
					once('started');
				});
				const mark = element('span', 'mark');
				mark.setAttribute('aria-hidden', 'true');
				mark.append(tick());
				row.append(radio, element('span', '', undefined, text), mark);
				group.append(row);
				return radio;
			});
			const last = index === questions.length - 1;
			const next = button('solid next', 'next', last ? labels.finish : labels.next, () =>
				last ? finish() : go(index + 1)
			);
			next.disabled = true;
			const moves = element('div', 'moves');
			if (index > 0) moves.append(button('quiet', 'back', labels.back, () => go(index - 1)));
			moves.append(next);
			step.append(group, moves);
			return { step, focus: ask, radios, next };
		});

		const matched = results.map((result) => {
			const step = element('div', 'step');
			const card = element('div', 'result', 'result');
			if (result.image !== undefined) {
				const picture = element('div', 'picture');
				const image = element('img', 'image', 'image');
				image.alt = result.alt ?? '';
				image.decoding = 'async';
				image.src = result.image;
				picture.append(image);
				card.append(picture);
			}
			const text = element('div', 'text');
			const name = element('h3', 'name');
			name.tabIndex = -1;
			name.append(result.title);
			const actions = element('div', 'actions');
			actions.append(
				button('solid', 'link', result.linkText, () => navigate(result.link)),
				button('quiet', 'restart', labels.restart, restart)
			);
			text.append(
				element('p', 'match', undefined, labels.match),
				name,
				element('p', 'about', undefined, result.text),
				actions
			);
			card.append(text);
			step.append(card);
			return { step, focus: name };
		});

		/** Every step: the questions, then the results. */
		const all = [...asked, ...matched];
		const show = (index: number) => {
			all.forEach(({ step }, i) => step.classList.toggle('off', i !== index));
			segments.forEach((segment, i) => segment.classList.toggle('done', i <= index));
		};
		/** Shows a step the reader asked for, and moves focus to it from the button now hidden. */
		function go(index: number) {
			show(index);
			all[index].focus.focus();
		}
		function finish() {
			once('finished');
			go(questions.length + match(answers.filter((answer) => answer !== undefined)));
		}
		function restart() {
			answers.fill(undefined);
			for (const { radios, next } of asked) {
				for (const radio of radios) radio.checked = false;
				next.disabled = true;
			}
			go(0);
		}

		const calm = (reducedMotion: boolean) => section.classList.toggle('still', reducedMotion);
		calm(environment().reducedMotion);
		onEnvironment((next) => calm(next.reducedMotion));

		show(0);
		steps.append(...all.map(({ step }) => step));
		section.append(heading, progress, steps);
		root.append(sheet, section);
	}
};
