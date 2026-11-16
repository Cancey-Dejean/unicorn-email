'use client';

// Mock state for notifications (issue 71). Everything starts off: nothing is emailed or pushed
// until the subscriber turns it on. Two channels, each a notice that a promotion arrived, never
// the promotion itself: an email digest (daily or weekly, to the address they signed in with)
// and browser notifications (this browser only, once it allows them). Each publisher they follow
// can use either, both or neither; changing it never unfollows.
import { useState } from 'react';
import { followedPublishers, publishers, type Publisher } from '@/designs/mock/data';

export type Mode = 'off' | 'digest' | 'browser' | 'both';
export type Frequency = 'daily' | 'weekly';
/** The browser's own permission: not asked yet, allowed, or blocked in its settings. */
export type Permission = 'default' | 'granted' | 'denied';

export const subscriberEmail = 'sam.rivera@example.com';
export const digestSender = 'Unicorn Email <digest@unicornemail.com>';

export const modeInfo: Record<Mode, { label: string; says: string }> = {
	both: { label: 'Digest and browser', says: 'In your digest, and a browser notification' },
	digest: { label: 'Digest only', says: 'Listed in your email digest' },
	browser: { label: 'Browser only', says: 'A browser notification when it arrives' },
	off: { label: 'Off', says: 'Only in your inbox, as now' }
};
export const modes: Mode[] = ['both', 'digest', 'browser', 'off'];

export const frequencyInfo: Record<Frequency, string> = {
	daily: 'Daily, at 8am',
	weekly: 'Weekly, on Monday at 8am'
};

export const usesDigest = (mode: Mode) => mode === 'both' || mode === 'digest';
export const usesBrowser = (mode: Mode) => mode === 'both' || mode === 'browser';

export const withDigest = (mode: Mode, on: boolean): Mode =>
	on ? (usesBrowser(mode) ? 'both' : 'digest') : usesBrowser(mode) ? 'browser' : 'off';
export const withBrowser = (mode: Mode, on: boolean): Mode =>
	on ? (usesDigest(mode) ? 'both' : 'browser') : usesDigest(mode) ? 'digest' : 'off';

export const unfollowNote =
	'Turning notifications off doesn’t unfollow: promotions still arrive in your inbox.';
export const contentNote =
	'Notices only: a promotion’s name and who sent it, with a link to read it here. Promotions themselves are never emailed.';

/** `blocked`: set up earlier, but this browser has since blocked notifications. */
export function useNotifyState(start: 'fresh' | 'set-up' | 'blocked' = 'fresh') {
	const setUp = start !== 'fresh';
	const [digest, setDigest] = useState(setUp);
	const [frequency, setFrequency] = useState<Frequency>('daily');
	const [browser, setBrowser] = useState(setUp);
	const [permission, setPermission] = useState<Permission>(
		start === 'blocked' ? 'denied' : setUp ? 'granted' : 'default'
	);
	const [modesBy, setModesBy] = useState<Record<string, Mode>>(() =>
		Object.fromEntries(
			followedPublishers.map((p) => [
				p.slug,
				!setUp
					? 'off'
					: p.slug === publishers.northwind.slug
						? 'both'
						: p.slug === publishers.kiln.slug
							? 'off'
							: 'digest'
			])
		)
	);
	return {
		digest,
		setDigest,
		frequency,
		setFrequency,
		browser,
		/** Turning browser notifications on asks the browser first, as the real one will. */
		setBrowser: (on: boolean) => {
			if (on && permission === 'default') setPermission('granted');
			setBrowser(on);
		},
		permission,
		setPermission,
		modeOf: (publisher: Publisher) => modesBy[publisher.slug] ?? 'off',
		setMode: (publisher: Publisher, mode: Mode) =>
			setModesBy((current) => ({ ...current, [publisher.slug]: mode })),
		setAll: (mode: Mode) =>
			setModesBy(Object.fromEntries(followedPublishers.map((p) => [p.slug, mode])))
	};
}

export type NotifyState = ReturnType<typeof useNotifyState>;

/** What the digest would list today: notices, newest first. */
export const digestItems = [
	{
		publisher: publishers.northwind,
		title: 'New harvest: Ethiopia Guji is back',
		when: 'Yesterday, 4:10pm'
	},
	{
		publisher: publishers.lumen,
		title: 'Meet the Stride 4',
		when: 'Yesterday, 11:02am'
	},
	{
		publisher: publishers.alderOak,
		title: 'The Autumn Table: 20% off solid oak dining',
		when: 'Yesterday, 9:30am'
	}
];
