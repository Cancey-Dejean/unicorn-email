import {
	allDeliveries,
	allPublishers,
	followedPublishers,
	type Delivery,
	type Publisher
} from '$designs/mock/data';

export const surfaces = [
	{ value: 'search', label: 'Search' },
	{ value: 'subscriptions', label: 'Subscriptions' },
	{ value: 'discover', label: 'Discover' }
] as const;
export type Surface = (typeof surfaces)[number]['value'];

/** The consent a subscriber gives by following. Shown wherever a follow happens. */
export const followConsent = (name: string) =>
	`Following lets ${name} deliver promotions to your Email Mark inbox. Nothing is sent to your email address, and they never see who you are. We record when you followed.`;

export const unfollowNote =
	'Unfollowing stops new promotions straight away. Ones you already received stay until you archive or hide them, and you can follow again at any time.';

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
export const followerCount = (publisher: Publisher) =>
	`${compact.format(publisher.followers)} followers`;

/** Local behaviour shared by the designs in this group. */
export class PublishersState {
	following = $state<string[]>(followedPublishers.map((p) => p.slug));
	/** Publisher waiting for the subscriber to confirm a follow or unfollow. */
	confirming = $state<{ publisher: Publisher; action: 'follow' | 'unfollow' } | null>(null);

	query = $state('');
	/** Slug of the publisher the inbox is filtered to, if any. */
	publisherFilter = $state<string | null>(null);
	unreadOnly = $state(false);

	followed = $derived(allPublishers.filter((p) => this.following.includes(p.slug)));
	suggested = $derived(allPublishers.filter((p) => !this.following.includes(p.slug)));

	results = $derived(
		allDeliveries.filter(
			(d) =>
				this.matches(d, this.query) &&
				(!this.publisherFilter || d.promotion.publisher.slug === this.publisherFilter) &&
				(!this.unreadOnly || d.unread)
		)
	);
	hasFilters = $derived(Boolean(this.query || this.publisherFilter || this.unreadOnly));

	matches(delivery: Delivery, query: string) {
		const q = query.trim().toLowerCase();
		return (
			!q ||
			[delivery.title, delivery.preheader, delivery.publisher].some((t) =>
				t.toLowerCase().includes(q)
			)
		);
	}

	searchPublishers(query: string) {
		const q = query.trim().toLowerCase();
		return allPublishers.filter(
			(p) => !q || [p.name, p.category, p.description].some((t) => t.toLowerCase().includes(q))
		);
	}

	isFollowing(publisher: Publisher) {
		return this.following.includes(publisher.slug);
	}

	follow(publisher: Publisher) {
		if (!this.isFollowing(publisher)) this.following = [...this.following, publisher.slug];
	}

	unfollow(publisher: Publisher) {
		this.following = this.following.filter((slug) => slug !== publisher.slug);
		if (this.publisherFilter === publisher.slug) this.publisherFilter = null;
	}

	confirm() {
		if (!this.confirming) return;
		const { publisher, action } = this.confirming;
		if (action === 'follow') this.follow(publisher);
		else this.unfollow(publisher);
		this.confirming = null;
	}

	clearFilters() {
		this.query = '';
		this.publisherFilter = null;
		this.unreadOnly = false;
	}

	lastReceived(publisher: Publisher) {
		return allDeliveries.find((d) => d.promotion.publisher.slug === publisher.slug)?.date ?? '—';
	}

	receivedCount(publisher: Publisher) {
		return allDeliveries.filter((d) => d.promotion.publisher.slug === publisher.slug).length;
	}
}
