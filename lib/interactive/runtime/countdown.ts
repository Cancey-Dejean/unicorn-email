// countdown@1.0.0 (issue 76; design 26, option 1): days, hours, minutes and seconds each in a
// tile with its label under it, counting down to `endsAt`. Days drop off when none are left, and
// in the last hour the tiles take the accent color. When it ends, the designer's ended text
// replaces the tiles and the component reports `ended` once.
//
// - Screen readers get `role="timer"` with a label in whole units, changed at most once a minute;
//   the tiles themselves are hidden from them, so seconds are never read out.
// - Each new number slides in, unless the reader asks for reduced motion (the app's environment
//   message or the frame's own media query).
// - It stops updating while scrolled out of view or while the page is hidden, and catches up
//   when it comes back.
// - Designers style it from their CSS with custom properties, which inherit into the shadow root
//   from the slot, and with `::part()`:
//     --countdown-tile-bg, --countdown-tile-fg, --countdown-accent, --countdown-radius,
//     --countdown-font; parts heading, unit, value (plus `final` in the last hour), label, ended.
//
// It uses the reader's clock: a clock that is wrong shows the wrong time left, as any web
// countdown would.
import type { Component } from './mount';

export type CountdownProps = {
	endsAt: string;
	label: string;
	endedText: string;
	units?: 'seconds' | 'minutes';
	unitLabels?: { days: string; hours: string; minutes: string; seconds: string };
};

type Unit = 'days' | 'hours' | 'minutes' | 'seconds';

const english: Record<Unit, [one: string, many: string]> = {
	days: ['Day', 'Days'],
	hours: ['Hour', 'Hours'],
	minutes: ['Minute', 'Minutes'],
	seconds: ['Second', 'Seconds']
};

const second = 1_000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;

const style = `
:host { display: block; }
.timer {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 0.5em;
	font: var(--countdown-font, inherit);
}
.heading, .label {
	margin: 0;
	font-size: 0.75em;
	font-weight: 500;
	letter-spacing: 0.1em;
	text-transform: uppercase;
	opacity: 0.7;
}
.tiles { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5em; }
.unit { display: flex; flex-direction: column; align-items: center; gap: 0.375em; }
.unit[hidden] { display: none; }
.value {
	display: flex;
	align-items: center;
	justify-content: center;
	overflow: hidden;
	min-width: 2.6667em;
	height: 2.6667em;
	padding: 0 0.25em;
	box-sizing: border-box;
	border-radius: var(--countdown-radius, 0.5rem);
	background: var(--countdown-tile-bg, #1c1917);
	color: var(--countdown-tile-fg, #fff);
	font-size: 1.5em;
	font-weight: 600;
	font-variant-numeric: tabular-nums;
}
.final .value { background: var(--countdown-accent, #ea580c); }
.label { font-size: 0.65em; }
.digits { display: block; }
.timer:not(.still) .digits.enter { animation: countdown-in 200ms ease-out; }
@keyframes countdown-in { from { transform: translateY(-100%); } }
@media (prefers-reduced-motion: reduce) {
	.digits.enter { animation: none !important; }
}
.ended {
	margin: 0;
	padding: 0.75em 1.25em;
	border-radius: var(--countdown-radius, 0.5rem);
	background: rgb(0 0 0 / 0.05);
	font-weight: 500;
}
`;

function split(ms: number) {
	const s = Math.floor(ms / second);
	return {
		days: Math.floor(s / 86_400),
		hours: Math.floor((s % 86_400) / 3_600),
		minutes: Math.floor((s % 3_600) / 60),
		seconds: s % 60
	};
}

export const countdown: Component = {
	mount(root, props, { report, environment, onEnvironment }) {
		const { endsAt, label, endedText, units = 'seconds', unitLabels } = props as CountdownProps;
		const deadline = Date.parse(endsAt);
		const step = units === 'minutes' ? minute : second;
		const name = (unit: Unit, n: number) =>
			unitLabels ? unitLabels[unit] : english[unit][n === 1 ? 0 : 1];

		const sheet = document.createElement('style');
		sheet.textContent = style;
		const timer = document.createElement('div');
		timer.className = 'timer';
		timer.setAttribute('role', 'timer');
		const heading = document.createElement('p');
		heading.className = 'heading';
		heading.setAttribute('part', 'heading');
		heading.setAttribute('aria-hidden', 'true');
		heading.textContent = label;
		const tiles = document.createElement('div');
		tiles.className = 'tiles';
		tiles.setAttribute('aria-hidden', 'true');
		timer.append(heading, tiles);
		root.append(sheet, timer);

		const shown: Unit[] =
			units === 'minutes' ? ['days', 'hours', 'minutes'] : ['days', 'hours', 'minutes', 'seconds'];
		const cells = new Map<
			Unit,
			{ unit: HTMLElement; value: HTMLElement; label: HTMLElement; text: string }
		>();
		for (const unit of shown) {
			const cell = document.createElement('div');
			cell.className = 'unit';
			cell.setAttribute('part', 'unit');
			const value = document.createElement('span');
			value.className = 'value';
			value.setAttribute('part', 'value');
			const text = document.createElement('span');
			text.className = 'label';
			text.setAttribute('part', 'label');
			cell.append(value, text);
			tiles.append(cell);
			cells.set(unit, { unit: cell, value, label: text, text: '' });
		}

		const motion = (reduced: boolean) => timer.classList.toggle('still', reduced);
		motion(environment().reducedMotion);
		onEnvironment((next) => motion(next.reducedMotion));

		let ended = false;
		let spoken = '';
		const render = (now: number) => {
			// With minutes the smallest unit, the time left rounds up, so it reads 1 until it ends.
			const left = Math.max(0, Math.ceil((deadline - now) / step) * step);
			if (left === 0) {
				if (!ended) {
					ended = true;
					const done = document.createElement('p');
					done.className = 'ended';
					done.setAttribute('part', 'ended');
					done.textContent = endedText;
					timer.replaceChildren(done);
					timer.setAttribute('aria-label', endedText);
				}
				return false;
			}
			const parts = split(left);
			const final = left <= hour;
			timer.classList.toggle('final', final);
			for (const [unit, cell] of cells) {
				const n = parts[unit];
				cell.unit.hidden = unit === 'days' && n === 0;
				cell.value.setAttribute('part', final ? 'value final' : 'value');
				cell.label.textContent = name(unit, n);
				const text = String(n).padStart(2, '0');
				if (text !== cell.text) {
					const digits = document.createElement('span');
					digits.className = cell.text === '' ? 'digits' : 'digits enter';
					digits.textContent = text;
					cell.value.replaceChildren(digits);
					cell.text = text;
				}
			}
			// Whole units only, so the label changes at most once a minute.
			const whole = Math.ceil(left / minute) * minute;
			const w = split(whole);
			const say = (unit: Unit, n: number) => `${n} ${name(unit, n)}`;
			const next =
				whole >= day
					? `${say('days', w.days)} ${say('hours', w.hours)}`
					: whole >= hour
						? `${say('hours', w.hours)} ${say('minutes', w.minutes)}`
						: say('minutes', w.minutes);
			if (next !== spoken) {
				spoken = next;
				timer.setAttribute('aria-label', `${label} ${next}`);
			}
			return true;
		};

		// Ticks on the boundary of the smallest unit shown, only while it can be seen.
		let handle: ReturnType<typeof setTimeout> | undefined;
		// Until the observer first reports, it hasn't been seen; without one, it always counts as seen.
		const observed = typeof IntersectionObserver === 'function';
		let onScreen = !observed;
		const visible = () => onScreen && document.visibilityState !== 'hidden';
		const stop = () => {
			if (handle !== undefined) clearTimeout(handle);
			handle = undefined;
		};
		const tick = () => {
			stop();
			const now = Date.now();
			const wasEnded = ended;
			if (!render(now)) {
				if (!wasEnded) report('ended');
				return;
			}
			if (visible()) handle = setTimeout(tick, ((deadline - now) % step) + 1);
		};

		// Drawn once before anything ticks; a promotion opened after the end only shows the text.
		if (!render(Date.now())) return;
		if (observed) {
			// Its first report starts the ticking if the countdown is on screen.
			new IntersectionObserver((entries) => {
				onScreen = entries.some((entry) => entry.isIntersecting);
				if (visible()) tick();
				else stop();
			}).observe(root.host);
		}
		document.addEventListener('visibilitychange', () => {
			if (visible()) tick();
			else stop();
		});
		if (!observed) tick();
	}
};
