// Mock content for the public brands designs (issue 161): every approved brand and the emails
// it made public. Subscribers-only emails are left out entirely, as visitors never learn of them.
// Brands with more than one email reuse their one reviewed promotion source under other titles.
import { allPublishers, promotions, type Promotion, type Publisher } from '@/designs/mock/data';

export type PublicEmail = {
	id: string;
	brand: Publisher;
	/** The rendered promotion, as stored for its current revision. */
	promotion: Promotion;
	title: string;
	preheader: string;
	/** As the list shows it. */
	date: string;
	/** Month heading for lists grouped by date. */
	month: string;
};

const email = (
	id: string,
	promotion: Promotion,
	date: string,
	month: string,
	title = promotion.title,
	preheader = promotion.preheader
): PublicEmail => ({ id, brand: promotion.publisher, promotion, title, preheader, date, month });

export const publicEmails: PublicEmail[] = [
	email('e1', promotions.autumnTable, 'Oct 24', 'October'),
	email('e2', promotions.guji, 'Oct 22', 'October'),
	email('e3', promotions.stride4, 'Oct 20', 'October'),
	email(
		'e4',
		promotions.autumnTable,
		'Oct 9',
		'October',
		'How we finish a tabletop',
		'Three coats of hardwax oil, and why we never use lacquer.'
	),
	email('e5', promotions.secondsSale, 'Sep 30', 'September'),
	email('e6', promotions.coastTrail, 'Sep 26', 'September'),
	email(
		'e7',
		promotions.guji,
		'Sep 18',
		'September',
		'Back on the bar: Colombia Huila',
		'Red apple and panela. Two sizes, ground to order.'
	),
	email('e8', promotions.readingList, 'Sep 3', 'September'),
	email(
		'e9',
		promotions.autumnTable,
		'Aug 28',
		'August',
		'The bench that started it all, remade',
		'Our first ever piece, back in oak and ash.'
	)
];

export type Brand = Publisher & { emails: PublicEmail[] };

/** Every approved brand, with its public emails newest first. Some have none yet. */
export const brands: Brand[] = allPublishers.map((publisher) => ({
	...publisher,
	emails: publicEmails.filter((e) => e.brand.slug === publisher.slug)
}));

export const brandCategories = [...new Set(brands.map((b) => b.category))].sort((a, b) =>
	a.localeCompare(b)
);

/** The brands the mock signed-in reader follows. */
export const followedSlugs = ['alder-oak', 'northwind-coffee', 'tidewater-outdoors'];

export const emailCount = (count: number) =>
	count === 0 ? 'No public emails yet' : count === 1 ? '1 public email' : `${count} public emails`;

export const emailFrameTitle = (e: PublicEmail) => `Email from ${e.brand.name}: ${e.title}`;

/** The shareable address of one email, as the real app will give it. */
export const emailUrl = (e: PublicEmail) => `unicornemail.com/brands/${e.brand.slug}/${e.id}`;

/** One line telling followers where the rest goes. */
export const followersNote = 'Followers also get subscribers-only emails in their inbox.';
