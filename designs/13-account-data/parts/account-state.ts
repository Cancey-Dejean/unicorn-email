'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

// Shared by all three options: the wording, the mock file and what can be done. Two people to
// look at, chosen with `?as=`: someone who only reads, and the only owner of a publisher.

export const person = { name: 'Jordan Lee', email: 'jordan@example.com' };
export const ownedPublisher = 'Alder & Oak';

export type Who = 'subscriber' | 'owner';

export const exportIncludes = [
	{ title: 'Your profile', detail: 'Your name and email address' },
	{ title: 'Who you follow', detail: 'Each follow, when you gave consent, and any unfollow' },
	{
		title: 'Your inbox',
		detail: 'What you received, and what you read, favorited, archived or hid'
	},
	{ title: 'Your reports', detail: 'Promotions you reported, with your reason and note' },
	{ title: 'Your publishers', detail: 'Publishers you are a member of, and your role' }
];

export const exportNote = 'A JSON file, ready to download now.';

export const whatGoes = [
	'Your name, email address and picture',
	'Your inbox, including anything you favorited or archived',
	'Who you follow: every publisher stops delivering to you straight away',
	'Your membership of any publisher'
];

export const whatStays =
	'Records other people rely on stay, without your name: that a consent was given or revoked, reports you made (without your note), and promotions you published.';

export const cannotUndo =
	'This can’t be undone. You can sign up again, but you start from nothing.';

export const blockedTitle = 'You can’t delete your account yet';
export const blockedBody = (publisher: string) =>
	`You’re the only owner of ${publisher}, and its promotions and followers depend on it. Ask Unicorn Email’s admins to close it or give it a new owner.`;

export const deletedTitle = 'Your account is deleted';
export const deletedBody = 'Your name, email address and inbox are gone. Thanks for reading.';

export const confirmWord = 'DELETE';

const mockExport = {
	exportedAt: '2026-11-01T17:40:00.000Z',
	profile: { name: person.name, email: person.email },
	follows: [
		{
			publisher: 'Northwind Coffee',
			consentedAt: '2026-09-14T10:02:00.000Z',
			source: 'brands',
			revokedAt: null
		}
	],
	inbox: [
		{
			publisher: 'Northwind Coffee',
			title: 'Ethiopia roast is back',
			receivedAt: '2026-10-20T08:00:00.000Z',
			read: true,
			favorite: false,
			archived: false,
			hidden: false
		}
	],
	reports: [],
	publishers: []
};

export function downloadExport() {
	const url = URL.createObjectURL(
		new Blob([JSON.stringify(mockExport, null, 2)], { type: 'application/json' })
	);
	const link = document.createElement('a');
	link.href = url;
	link.download = 'unicorn-email-data.json';
	link.click();
	URL.revokeObjectURL(url);
}

export function useAccountState() {
	const who: Who = useSearchParams().get('as') === 'owner' ? 'owner' : 'subscriber';
	const [deleted, setDeleted] = useState(false);
	return {
		who,
		blocked: who === 'owner',
		deleted,
		confirmDelete: () => setDeleted(true),
		restart: () => setDeleted(false)
	};
}

export type AccountState = ReturnType<typeof useAccountState>;
