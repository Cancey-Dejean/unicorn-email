'use client';

// The design's mock clock: a countdown that really ticks, started at a point that shows each
// state. Not part of the design.
import { useEffect, useState } from 'react';

export type Scene = 'counting' | 'final' | 'ended' | 'reduced' | 'styled';

export const scenes: { value: Scene; label: string }[] = [
	{ value: 'counting', label: 'Counting' },
	{ value: 'final', label: 'Last minutes' },
	{ value: 'ended', label: 'Ended' },
	{ value: 'reduced', label: 'Reduced motion' },
	{ value: 'styled', label: 'Styled by the designer' }
];

const second = 1_000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;

/** How long is left when each scene starts. */
const startsAt: Record<Scene, number> = {
	counting: 2 * day + 4 * hour + 13 * minute + 59 * second,
	final: 4 * minute + 58 * second,
	ended: 0,
	reduced: 2 * day + 4 * hour + 13 * minute + 59 * second,
	styled: 2 * day + 4 * hour + 13 * minute + 59 * second
};

/** The sale's length, for options that show how much of it is gone. */
export const saleLength = 7 * day;

/** The scene shown, what is left (ticking), and the deadline it counts to. */
export function useCountdown() {
	const [clock, setClock] = useState(() => {
		const now = Date.now();
		return { scene: 'counting' as Scene, now, deadline: now + startsAt.counting };
	});
	useEffect(() => {
		const timer = setInterval(() => setClock((c) => ({ ...c, now: Date.now() })), 250);
		return () => clearInterval(timer);
	}, []);
	/** Shows a scene, starting the clock again where that scene starts. */
	function setScene(scene: Scene) {
		const now = Date.now();
		setClock({ scene, now, deadline: now + startsAt[scene] });
	}
	const left = Math.max(0, clock.deadline - clock.now);
	return {
		scene: clock.scene,
		setScene,
		left,
		deadline: new Date(clock.deadline),
		ended: left === 0
	};
}

export function split(ms: number) {
	const s = Math.floor(ms / second);
	return {
		days: Math.floor(s / 86_400),
		hours: Math.floor((s % 86_400) / 3_600),
		minutes: Math.floor((s % 3_600) / 60),
		seconds: s % 60
	};
}

export const pad = (n: number) => String(n).padStart(2, '0');

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * What the timer says to assistive technology: whole units only, so it changes at most once a
 * minute and never reads out seconds.
 */
export function spoken(ms: number) {
	const { days, hours, minutes } = split(ms);
	if (ms === 0) return 'Ended';
	if (days > 0) return `${plural(days, 'day')} ${plural(hours, 'hour')}`;
	if (hours > 0) return `${plural(hours, 'hour')} ${plural(minutes, 'minute')}`;
	return minutes > 0 ? plural(minutes, 'minute') : 'less than a minute';
}

/** The last hour, when every option changes how it looks. */
export const isFinal = (ms: number) => ms > 0 && ms < hour;
