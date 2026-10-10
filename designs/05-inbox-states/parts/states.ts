import type { Component } from 'svelte';
import BanIcon from '@lucide/svelte/icons/ban';
import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
import InboxIcon from '@lucide/svelte/icons/inbox';
import SearchXIcon from '@lucide/svelte/icons/search-x';
import StarIcon from '@lucide/svelte/icons/star';

// The states this group covers, with one set of wording shared by every option so the options
// differ only in how a state is presented.
export type InboxStateInfo = {
	key: string;
	label: string;
	/** Which part of the app the state appears in. */
	area: 'inbox' | 'reader';
	kind: 'empty' | 'loading' | 'error';
	icon?: Component;
	title?: string;
	description?: string;
	action?: string;
	secondary?: string;
};

export const query = 'oak tabel';

export const states: InboxStateInfo[] = [
	{
		key: 'inbox-empty',
		label: 'Empty inbox',
		area: 'inbox',
		kind: 'empty',
		icon: InboxIcon,
		title: 'Your inbox is empty',
		description: 'Promotions from publishers you follow arrive here. Follow a few to get started.',
		action: 'Discover publishers'
	},
	{
		key: 'folder-empty',
		label: 'Empty folder',
		area: 'inbox',
		kind: 'empty',
		icon: StarIcon,
		title: 'No favorites yet',
		description: 'Star a promotion to keep it here, even after you archive it.',
		action: 'Back to Inbox'
	},
	{
		key: 'no-results',
		label: 'No search results',
		area: 'inbox',
		kind: 'empty',
		icon: SearchXIcon,
		title: `No promotions match “${query}”`,
		description: 'Check the spelling, or clear the search and filters to see everything.',
		action: 'Clear search and filters'
	},
	{ key: 'inbox-loading', label: 'Inbox loading', area: 'inbox', kind: 'loading' },
	{
		key: 'inbox-error',
		label: 'Inbox error',
		area: 'inbox',
		kind: 'error',
		icon: CircleAlertIcon,
		title: 'We couldn’t load your inbox',
		description: 'The problem is on our side, and your promotions are safe. Try again in a moment.',
		action: 'Try again',
		secondary: 'Check service status'
	},
	{ key: 'reader-loading', label: 'Reader loading', area: 'reader', kind: 'loading' },
	{
		key: 'reader-error',
		label: 'Reader error',
		area: 'reader',
		kind: 'error',
		icon: CircleAlertIcon,
		title: 'This promotion didn’t load',
		description: 'It is still in your inbox. Try again, or go back and open it later.',
		action: 'Try again',
		secondary: 'Back to Inbox'
	},
	{
		key: 'reader-unavailable',
		label: 'Promotion removed',
		area: 'reader',
		kind: 'error',
		icon: BanIcon,
		title: 'This promotion is no longer available',
		description:
			'It was removed for breaking Email Mark’s content rules. You don’t need to do anything.',
		action: 'Back to Inbox',
		secondary: 'Unfollow Kiln Ceramics'
	}
];

/** Other empty folders use the same layout with their own words. */
export const folderVariants = [
	{ folder: 'Unread', title: 'You’re all caught up', description: 'Nothing unread.' },
	{
		folder: 'Archive',
		title: 'Nothing archived',
		description: 'Archived promotions are kept here.'
	}
];
