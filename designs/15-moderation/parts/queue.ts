'use client';

// Mock queue and state shared by the three moderation options (issue 64). Everything an admin
// needs to look at, in one place:
// - held: a send from a publisher that isn't verified yet. Nothing goes out until it's approved.
// - reported: a live promotion subscribers reported (today's Reports sheet).
// - flagged: a live promotion published with warnings from the prepublish checks.
import { useState } from 'react';
import { promotions, type Promotion } from '@/designs/mock/data';

export type QueueKind = 'held' | 'reported' | 'flagged';

export type QueueItem = {
	id: string;
	kind: QueueKind;
	promotion: Promotion;
	/** When it joined the queue, worded to follow nothing ("12 min ago"). */
	when: string;
	/** Why it's here, one short line each. */
	why: string[];
	/** For a held send: who it goes to and when. */
	send?: { audience: number; at: string };
	/** The publisher is verified: their sends go out without review. */
	verified: boolean;
};

export const kindInfo: Record<
	QueueKind,
	{ label: string; plural: string; approve: string; reject: string }
> = {
	held: {
		label: 'Waiting to send',
		plural: 'Waiting to send',
		approve: 'Approve send',
		reject: 'Reject'
	},
	reported: { label: 'Reported', plural: 'Reported', approve: 'Keep it', reject: 'Take down' },
	flagged: {
		label: 'Flagged by checks',
		plural: 'Flagged by checks',
		approve: 'Looks fine',
		reject: 'Take down'
	}
};

/** What each decision does, spelled out where it's made. */
export const outcomes: Record<QueueKind, { approve: string; reject: string }> = {
	held: {
		approve: 'It sends now, or at its scheduled time.',
		reject:
			'It never sends. The publisher sees your reason in the studio and can change it and send again.'
	},
	reported: {
		approve: 'It stays in inboxes. The reports are kept but leave the queue.',
		reject: 'It disappears from every inbox. Readers who open it see that it was removed.'
	},
	flagged: {
		approve: 'It stays in inboxes and leaves the queue.',
		reject: 'It disappears from every inbox. Readers who open it see that it was removed.'
	}
};

export const rejectReasons = [
	'Spam or misleading',
	'Harmful or unsafe content',
	'Impersonation',
	'Breaks the content rules',
	'Other'
] as const;
export type RejectReason = (typeof rejectReasons)[number];

/** A held send's reason, naming its publisher. */
const notVerified = (promotion: Promotion, first = false) =>
	first
		? `First send from ${promotion.publisher.name}, which isn’t verified yet`
		: `${promotion.publisher.name} isn’t verified yet`;

export const queueItems: QueueItem[] = [
	{
		id: 'q1',
		kind: 'held',
		promotion: promotions.lowTides,
		when: '12 min ago',
		why: [notVerified(promotions.lowTides, true)],
		send: { audience: promotions.lowTides.publisher.followers, at: 'As soon as it’s approved' },
		verified: false
	},
	{
		id: 'q2',
		kind: 'reported',
		promotion: promotions.stride4,
		when: '1 hr ago',
		why: ['3 reports: Spam or misleading (2), Impersonation (1)'],
		verified: true
	},
	{
		id: 'q3',
		kind: 'held',
		promotion: promotions.springList,
		when: '2 hr ago',
		why: [notVerified(promotions.springList)],
		send: {
			audience: promotions.springList.publisher.followers,
			at: 'Scheduled for tomorrow, 9:00 AM'
		},
		verified: false
	},
	{
		id: 'q4',
		kind: 'flagged',
		promotion: promotions.secondsSale,
		when: 'Yesterday',
		why: ['A link’s text names another site than it goes to', '2 images have no alt text'],
		verified: true
	},
	{
		id: 'q5',
		kind: 'held',
		promotion: promotions.celadonNotes,
		when: 'Yesterday',
		why: [notVerified(promotions.celadonNotes)],
		send: { audience: promotions.celadonNotes.publisher.followers, at: 'As soon as it’s approved' },
		verified: false
	}
];

export type Decision = { id: string; approved: boolean; reason?: RejectReason; note?: string };

export function useQueue() {
	const [decided, setDecided] = useState<Decision[]>([]);
	const [verified, setVerified] = useState<string[]>([]);
	const [rejecting, setRejecting] = useState<QueueItem | null>(null);
	const open = queueItems
		.filter((item) => !decided.some((d) => d.id === item.id))
		.map((item) => ({
			...item,
			verified: item.verified || verified.includes(item.promotion.publisher.slug)
		}));
	return {
		open,
		decided,
		count: (kind?: QueueKind) => open.filter((item) => !kind || item.kind === kind).length,
		approve: (item: QueueItem) => setDecided((d) => [...d, { id: item.id, approved: true }]),
		askToReject: setRejecting,
		rejecting,
		reject: (reason: RejectReason, note: string) => {
			if (!rejecting) return;
			setDecided((d) => [...d, { id: rejecting.id, approved: false, reason, note }]);
			setRejecting(null);
		},
		verify: (slug: string) => setVerified((v) => [...v, slug]),
		undo: () => setDecided((d) => d.slice(0, -1))
	};
}

export type QueueState = ReturnType<typeof useQueue>;
