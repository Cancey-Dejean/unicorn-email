'use client';

// Mock content and state shared by the three Moderator options.
// - A case is a brand's: minor reports about one of its promotions. The brand sees the reason, how
//   many and the day, never who reported it or their note.
// - A site item is Unicorn Email's: a serious report, a send from a brand that isn't verified, or a
//   case that left its brand, with what the brand wrote.
// Today is always October 12, 2026.
import { useState } from 'react';
import { promotions, type Promotion } from '@/designs/mock/data';
import type { QueueItem, QueueState, RejectReason } from '@/designs/15-moderation/parts/queue';

export type View = 'brand' | 'both' | 'team' | 'users';
export const views: { value: View; label: string }[] = [
	{ value: 'brand', label: 'Brand' },
	{ value: 'both', label: 'Both roles' },
	{ value: 'team', label: 'Team' },
	{ value: 'users', label: 'Users' }
];

export type CaseStatus = 'open' | 'closed' | 'escalated';
export type CaseEvent = { text: string; when: string; quote?: string };
export type ReportCase = {
	id: string;
	promotion: Promotion;
	status: CaseStatus;
	reasons: { reason: string; count: number }[];
	/** Days until it goes to Unicorn Email by itself. */
	daysLeft: number;
	/** When the last thing happened. */
	latest: string;
	events: CaseEvent[];
};

export const reportCount = (item: ReportCase) =>
	item.reasons.reduce((sum, { count }) => sum + count, 0);
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

const you = 'Ines Okafor';

const firstCases: ReportCase[] = [
	{
		id: 'c1',
		promotion: promotions.autumnTable,
		status: 'open',
		reasons: [
			{ reason: 'Wrong price or offer', count: 4 },
			{ reason: 'Broken or hard to read', count: 1 }
		],
		daysLeft: 1,
		latest: 'Oct 12',
		events: [
			{ text: '3 reports: Wrong price or offer', when: 'Oct 10' },
			{ text: '1 report: Broken or hard to read', when: 'Oct 11' },
			{ text: '1 report: Wrong price or offer', when: 'Oct 12' }
		]
	},
	{
		id: 'c2',
		promotion: promotions.fenwickChair,
		status: 'open',
		reasons: [{ reason: 'Not what I followed for', count: 2 }],
		daysLeft: 3,
		latest: 'Oct 12',
		events: [{ text: '2 reports: Not what I followed for', when: 'Oct 12' }]
	},
	{
		id: 'c3',
		promotion: { ...promotions.fenwickChair, title: 'Workshop open day: Saturday tours' },
		status: 'closed',
		reasons: [{ reason: 'Broken or hard to read', count: 3 }],
		daysLeft: 0,
		latest: 'Oct 4',
		events: [
			{ text: '3 reports: Broken or hard to read', when: 'Oct 3' },
			{
				text: 'Theo Barros closed it',
				when: 'Oct 4',
				quote: 'The map was too wide on phones. Fixed and updated for everyone who got it.'
			}
		]
	},
	{
		id: 'c4',
		promotion: { ...promotions.autumnTable, title: 'Last call: free delivery on benches' },
		status: 'escalated',
		reasons: [{ reason: 'Wrong price or offer', count: 5 }],
		daysLeft: 0,
		latest: 'Oct 9',
		events: [
			{ text: '2 reports: Wrong price or offer', when: 'Oct 5' },
			{
				text: 'Theo Barros closed it',
				when: 'Oct 6',
				quote: 'Delivery is free over $500, as the small print says.'
			},
			{ text: '3 more reports, so it went to Unicorn Email', when: 'Oct 9' }
		]
	}
];

export function useCases() {
	const [cases, setCases] = useState(firstCases);
	const settle = (id: string, status: CaseStatus, event: CaseEvent) =>
		setCases((all) =>
			all.map((item) =>
				item.id === id
					? { ...item, status, latest: event.when, events: [...item.events, event] }
					: item
			)
		);
	return {
		cases,
		open: cases.filter((item) => item.status === 'open'),
		close: (id: string, reply: string) =>
			settle(id, 'closed', { text: `${you} closed it`, when: 'Just now', quote: reply }),
		escalate: (id: string, message: string) =>
			settle(id, 'escalated', {
				text: `${you} sent it to Unicorn Email`,
				when: 'Just now',
				quote: message
			})
	};
}
export type CasesState = ReturnType<typeof useCases>;

export type SiteItem = QueueItem & {
	/** What readers wrote. Unicorn Email's moderators see it, the brand never does. */
	notes?: string[];
	/** For a case that left its brand. */
	fromBrand?: { why: string; quote?: string; by?: string };
};

const siteItems: SiteItem[] = [
	{
		id: 's1',
		kind: 'reported',
		promotion: promotions.stride4,
		when: '20 min ago',
		why: ['3 reports: Scam or misleading (2), Impersonation (1)'],
		notes: ['The “free pair” link asks for a card number.', 'This isn’t the real Lumen shop.'],
		verified: true
	},
	{
		id: 's2',
		kind: 'reported',
		promotion: promotions.guji,
		when: '1 hr ago',
		why: ['5 reports: Wrong price or offer'],
		fromBrand: {
			why: 'The brand closed it, then 3 more readers reported it',
			quote: 'The price is per 250 g bag, as the label says.',
			by: 'Northwind Coffee, Oct 10'
		},
		verified: true
	},
	{
		id: 's3',
		kind: 'reported',
		promotion: promotions.readingList,
		when: '3 hr ago',
		why: ['2 reports: Broken or hard to read'],
		fromBrand: { why: 'Nobody at the brand closed it in 3 days' },
		verified: true
	},
	{
		id: 's4',
		kind: 'held',
		promotion: promotions.celadonNotes,
		when: 'Yesterday',
		why: ['Kiln Ceramics isn’t verified yet'],
		send: { audience: promotions.celadonNotes.publisher.followers, at: 'As soon as it’s approved' },
		verified: false
	}
];

/** The same shape as design 15's queue, so its actions and its Take down dialog work as they are. */
export function useSiteQueue(): Omit<QueueState, 'open'> & {
	open: SiteItem[];
	/** With what has been decided. */
	all: SiteItem[];
} {
	const [decided, setDecided] = useState<QueueState['decided']>([]);
	const [rejecting, setRejecting] = useState<QueueItem | null>(null);
	const open = siteItems.filter((item) => !decided.some((d) => d.id === item.id));
	return {
		open,
		all: siteItems,
		decided,
		count: (kind) => open.filter((item) => !kind || item.kind === kind).length,
		approve: (item) => setDecided((d) => [...d, { id: item.id, approved: true }]),
		askToReject: setRejecting,
		rejecting,
		reject: (reason: RejectReason, note: string) => {
			if (!rejecting) return;
			setDecided((d) => [...d, { id: rejecting.id, approved: false, reason, note }]);
			setRejecting(null);
		},
		// Verifying a brand stays with site admins.
		verify: () => undefined,
		undo: () => setDecided((d) => d.slice(0, -1))
	};
}
export type SiteQueue = ReturnType<typeof useSiteQueue>;
