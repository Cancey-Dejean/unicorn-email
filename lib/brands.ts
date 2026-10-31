/** How many public emails a brand has, in words. */
export const emailCount = (count: number) =>
	count === 0 ? 'No public emails yet' : count === 1 ? '1 public email' : `${count} public emails`;

/** The line on a brand page about what only followers get. */
export const followersNote = 'Followers also get subscribers-only emails in their inbox.';

/** A public email's own address on the site, relative. */
export const emailPath = (slug: string, promotionId: string) => `/brands/${slug}/${promotionId}`;

const sentDate = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	year: 'numeric',
	timeZone: 'UTC'
});

/**
 * When a public email went out, as "Oct 8, 2026". In UTC, so the server's render and the
 * browser's agree.
 */
export const formatSent = (at: number) => sentDate.format(at);
