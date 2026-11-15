'use client';

// Mock state shared by the three notice-and-appeal options (issue 66). An admin's decision about
// a publisher (a promotion taken down, or the publisher suspended) reaches the publisher as a
// notice with the reason. They can appeal it once, with a short message; an admin upholds the
// decision or reverses it, with a reason, and both sides are in the audit log.
import { useState } from 'react';
import { promotions, publishers } from '@/designs/mock/data';

export const publisher = publishers.alderOak;
export const promotion = promotions.autumnTable;

export type NoticeKind = 'takedown' | 'suspension';

export type Notice = {
	kind: NoticeKind;
	/** What the decision was about, as the publisher knows it. */
	subject: string;
	title: string;
	/** The admin's reason, from the admins' list. Never their note. */
	reason: string;
	/** A plain line on what the reason covers. */
	explanation: string;
	decidedOn: string;
	/** What the decision means for the publisher right now. */
	effects: string[];
};

export const notices: Record<NoticeKind, Notice> = {
	takedown: {
		kind: 'takedown',
		subject: promotion.title,
		title: 'A promotion was taken down',
		reason: 'Spam or misleading',
		explanation: 'The promotion’s offer didn’t match the sale on your website.',
		decidedOn: 'Nov 12',
		effects: [
			'Subscribers can no longer read it, in their inbox or on your brand page.',
			'Your other promotions aren’t affected, and you can keep publishing.'
		]
	},
	suspension: {
		kind: 'suspension',
		subject: publisher.name,
		title: `${publisher.name} is suspended`,
		reason: 'Impersonation',
		explanation: 'Your publisher looked like another brand’s.',
		decidedOn: 'Nov 12',
		effects: [
			'You can’t publish or schedule, and anything scheduled was cancelled.',
			'Promotions already delivered stay in inboxes, and your followers are kept.'
		]
	}
};

/**
 * Where the appeal stands:
 * - none: not appealed
 * - waiting: sent, an admin hasn't decided
 * - upheld: the decision stands, with the admin's reply
 * - reversed: the promotion is back, or the publisher reinstated
 */
export type AppealStatus = 'none' | 'waiting' | 'upheld' | 'reversed';
export const appealStatuses: AppealStatus[] = ['none', 'waiting', 'upheld', 'reversed'];
export const appealLabels: Record<AppealStatus, string> = {
	none: 'Not appealed',
	waiting: 'Appeal waiting',
	upheld: 'Decision upheld',
	reversed: 'Reversed'
};

/** The longest appeal message. */
export const maxAppealLength = 1000;

export const sampleMessage =
	'The 20% off was live on our site that whole week; the code is AUTUMN20 and it applied at checkout. Happy to send screenshots.';

/** The admin's reply when they uphold it, which the publisher sees. */
export const upheldReply =
	'The code applied only to two of the six pieces shown, so the offer was misleading.';

export function useAppeal(initial: AppealStatus = 'none') {
	const [kind, setKind] = useState<NoticeKind>('takedown');
	const [status, setStatus] = useState<AppealStatus>(initial);
	const [message, setMessage] = useState('');
	return {
		kind,
		setKind,
		notice: notices[kind],
		status,
		setStatus,
		message,
		setMessage,
		send: () => setStatus('waiting')
	};
}

export type Appeal = ReturnType<typeof useAppeal>;
