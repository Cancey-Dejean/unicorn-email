import { useState } from 'react';
import {
	allDeliveries,
	allPublishers,
	followedPublishers,
	type Delivery,
	type Publisher
} from '@/designs/mock/data';

export const surfaces = [
	{ value: 'search', label: 'Search' },
	{ value: 'subscriptions', label: 'Subscriptions' },
	{ value: 'discover', label: 'Discover' }
] as const;
export type Surface = (typeof surfaces)[number]['value'];

export const isSurface = (value: unknown): value is Surface =>
	surfaces.some((s) => s.value === value);

/** The consent a subscriber gives by following. Shown wherever a follow happens. */
export const followConsent = (name: string) =>
	`Following lets ${name} deliver promotions to your Unicorn Email inbox. Nothing is sent to your email address, and they never see who you are. We record when you followed.`;

export const unfollowNote =
	'Unfollowing stops new promotions straight away. Ones you already received stay until you archive or hide them, and you can follow again at any time.';

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
export const followerCount = (publisher: Publisher) =>
	`${compact.format(publisher.followers)} followers`;

export const lastReceived = (publisher: Publisher) =>
	allDeliveries.find((d) => d.promotion.publisher.slug === publisher.slug)?.date ?? '—';

export const receivedCount = (publisher: Publisher) =>
	allDeliveries.filter((d) => d.promotion.publisher.slug === publisher.slug).length;

function matches(delivery: Delivery, query: string) {
	const q = query.trim().toLowerCase();
	return (
		!q ||
		[delivery.title, delivery.preheader, delivery.publisher].some((t) =>
			t.toLowerCase().includes(q)
		)
	);
}

export function searchPublishers(query: string) {
	const q = query.trim().toLowerCase();
	return allPublishers.filter(
		(p) => !q || [p.name, p.category, p.description].some((t) => t.toLowerCase().includes(q))
	);
}

type Confirming = { publisher: Publisher; action: 'follow' | 'unfollow' };

/** Local behaviour shared by the designs in this group. */
export function usePublishers({
	query: initialQuery = '',
	publisherFilter: initialFilter = null
}: { query?: string; publisherFilter?: string | null } = {}) {
	const [following, setFollowing] = useState<string[]>(() => followedPublishers.map((p) => p.slug));
	/** Publisher waiting for the subscriber to confirm a follow or unfollow. */
	const [confirming, setConfirming] = useState<Confirming | null>(null);
	const [query, setQuery] = useState(initialQuery);
	/** Slug of the publisher the inbox is filtered to, if any. */
	const [publisherFilter, setPublisherFilter] = useState<string | null>(initialFilter);
	const [unreadOnly, setUnreadOnly] = useState(false);

	const isFollowing = (publisher: Publisher) => following.includes(publisher.slug);

	function follow(publisher: Publisher) {
		setFollowing((current) =>
			current.includes(publisher.slug) ? current : [...current, publisher.slug]
		);
	}

	function unfollow(publisher: Publisher) {
		setFollowing((current) => current.filter((slug) => slug !== publisher.slug));
		if (publisherFilter === publisher.slug) setPublisherFilter(null);
	}

	return {
		query,
		setQuery,
		publisherFilter,
		setPublisherFilter,
		unreadOnly,
		setUnreadOnly,
		confirming,
		setConfirming,
		followed: allPublishers.filter(isFollowing),
		suggested: allPublishers.filter((p) => !isFollowing(p)),
		results: allDeliveries.filter(
			(d) =>
				matches(d, query) &&
				(!publisherFilter || d.promotion.publisher.slug === publisherFilter) &&
				(!unreadOnly || d.unread)
		),
		hasFilters: Boolean(query || publisherFilter || unreadOnly),
		isFollowing,
		follow,
		unfollow,
		confirm() {
			if (!confirming) return;
			if (confirming.action === 'follow') follow(confirming.publisher);
			else unfollow(confirming.publisher);
			setConfirming(null);
		},
		clearFilters() {
			setQuery('');
			setPublisherFilter(null);
			setUnreadOnly(false);
		}
	};
}

export type Publishers = ReturnType<typeof usePublishers>;
