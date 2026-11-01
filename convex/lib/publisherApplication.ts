// What a publisher application may hold (issue 185), shared by `publishers.apply` and the form,
// which checks before sending.

export const publisherCategories = [
	'Home',
	'Food & drink',
	'Sport',
	'Books',
	'Outdoors',
	'Other'
] as const;

export const publisherCadences = [
	'Weekly',
	'A few times a month',
	'Monthly',
	'Occasionally'
] as const;

/** Longest publisher name. */
export const maxPublisherNameLength = 80;
/** Longest answer to "What will you publish?". */
export const maxPublisherDescriptionLength = 1000;
/** Longest website address. */
export const maxPublisherWebsiteLength = 200;

/** The URL part of a brand page's address, from the publisher's name. */
export function slugFor(name: string) {
	return (
		name
			.normalize('NFKD')
			.replace(/\p{Mark}/gu, '')
			.toLowerCase()
			.replace(/&/g, ' and ')
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '')
			.slice(0, 60)
			.replace(/-+$/, '') || 'publisher'
	);
}
