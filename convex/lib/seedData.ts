// Who and what `vp run seed` creates (issue 34). Shared by `scripts/seed.ts`, which creates the
// people in Clerk, and `convex/seed.ts`, which writes them and their roles to Convex.

/**
 * Clerk development instances accept the verification code 424242 for any address with a
 * `+clerk_test` subaddress, so each person can sign in without a real inbox.
 */
export const seedPeople = {
	admin: { firstName: 'Morgan', lastName: 'Reyes', email: 'morgan+clerk_test@example.com' },
	alderOakDesigner: { firstName: 'Sam', lastName: 'Okafor', email: 'sam+clerk_test@example.com' },
	northwindDesigner: {
		firstName: 'Priya',
		lastName: 'Nair',
		email: 'priya+clerk_test@example.com'
	},
	subscriberOne: { firstName: 'Jordan', lastName: 'Lee', email: 'jordan+clerk_test@example.com' },
	subscriberTwo: { firstName: 'Riley', lastName: 'Chen', email: 'riley+clerk_test@example.com' },
	// The core-flow e2e test's own designer and subscriber (issue 52), so it never touches the
	// people the other tests read.
	coreFlowDesigner: {
		firstName: 'Avery',
		lastName: 'Core',
		email: 'avery-core+clerk_test@example.com'
	},
	coreFlowSubscriber: {
		firstName: 'Quinn',
		lastName: 'Flow',
		email: 'quinn-flow+clerk_test@example.com'
	},
	publicPagesDesigner: {
		firstName: 'Casey',
		lastName: 'Page',
		email: 'casey-page+clerk_test@example.com'
	}
} as const;

export type SeedPerson = keyof typeof seedPeople;

/**
 * The approved publishers from the design mock data. Two have a designer as owner; the rest
 * have no members (the admin applied for them), so the designer personas stay unrelated.
 */
export const seedPublishers = [
	{
		slug: 'alder-oak',
		name: 'Alder & Oak',
		category: 'Home',
		description: 'Solid wood furniture, made to order in small batches.',
		cadence: 'About twice a month',
		owner: 'alderOakDesigner'
	},
	{
		slug: 'northwind-coffee',
		name: 'Northwind Coffee',
		category: 'Food & drink',
		description: 'Single-origin coffee roasted weekly, with first access for followers.',
		cadence: 'Weekly',
		owner: 'northwindDesigner'
	},
	{
		slug: 'lumen-running',
		name: 'Lumen Running',
		category: 'Sport',
		description: 'Road and trail running shoes with a 30-day road test.',
		cadence: 'A few times a month'
	},
	{
		slug: 'field-notes-press',
		name: 'Field Notes Press',
		category: 'Books',
		description: 'An independent press publishing essays, nature writing and fiction.',
		cadence: 'Monthly'
	},
	{
		slug: 'kiln-ceramics',
		name: 'Kiln Ceramics',
		category: 'Home',
		description: 'Hand-thrown tableware from a four-person studio.',
		cadence: 'Occasionally'
	},
	{
		slug: 'tidewater-outdoors',
		name: 'Tidewater Outdoors',
		category: 'Outdoors',
		description: 'Guided coastal walks and the kit our guides actually carry.',
		cadence: 'Twice a month'
	},
	{
		slug: 'core-flow-test-shop',
		name: 'Core Flow Test Shop',
		category: 'Testing',
		description: 'Publishes once per run of the core-flow e2e test. Nobody seeded follows it.',
		cadence: 'Every test run',
		owner: 'coreFlowDesigner'
	},
	{
		slug: 'public-pages-test-shop',
		name: 'Public Pages Test Shop',
		category: 'Testing',
		description: 'Made public and private again by the public pages e2e test. Nobody follows it.',
		cadence: 'Every test run',
		owner: 'publicPagesDesigner'
	}
] as const satisfies ReadonlyArray<{ owner?: SeedPerson } & Record<string, string>>;

/** The core-flow test's publisher, and its daily publish limit in place of the default. */
export const coreFlowPublisher = { slug: 'core-flow-test-shop', publishLimit: 1000 } as const;

/**
 * Publisher applications waiting for approval (issue 53), so the admin has some to review.
 * Nobody is a member or follows them. The seed adds them once and leaves them as the admin left
 * them, so the e2e tests only look at them.
 */
export const seedApplications = [
	{
		slug: 'copper-pot',
		name: 'Copper Pot',
		category: 'Food & drink',
		description: 'Cookware that lasts, plus one good recipe with every launch.',
		cadence: 'Monthly'
	},
	{
		slug: 'paper-lantern-books',
		name: 'Paper Lantern Books',
		category: 'Books',
		description: 'Translated fiction in small, well-made editions.',
		cadence: 'Occasionally'
	}
] as const;

/**
 * The admin e2e test's publisher (issue 53): approved, with no members, followers or
 * promotions, so suspending and reinstating it touches nobody else's data.
 */
export const adminTestPublisher = {
	slug: 'admin-test-shop',
	name: 'Admin Test Shop',
	category: 'Testing',
	description: 'Suspended and reinstated by the admin e2e test. Nobody follows it.',
	cadence: 'Never'
} as const;

type SeedPublisher = (typeof seedPublishers)[number]['slug'];

/**
 * One promotion per publisher, as in the design mock data. `source` names the reviewed HTML
 * and CSS in `designs/mock/promotions/sources.generated.ts` (issue 40). Those marked `public`
 * show on their brand's public page (issue 167). Alder & Oak's, Field Notes Press's, Kiln
 * Ceramics's and Tidewater Outdoors's first promotions stay subscribers only, and each of
 * those brands has a second, public one.
 */
export const seedPromotions = [
	{
		source: 'autumn-table',
		publisher: 'alder-oak',
		title: 'The Autumn Table: 20% off solid oak dining',
		preheader: 'Six new pieces, made to order and delivered before the holidays.'
	},
	{
		source: 'guji',
		publisher: 'northwind-coffee',
		title: 'New harvest: Ethiopia Guji is back',
		preheader: 'Bright, floral and limited to 400 bags. Subscribers get first pour.',
		visibility: 'public'
	},
	{
		source: 'stride-4',
		publisher: 'lumen-running',
		title: 'Meet the Stride 4',
		preheader: 'Lighter foam, wider toe box, same 30-day road test.',
		visibility: 'public'
	},
	{
		source: 'reading-list',
		publisher: 'field-notes-press',
		title: 'Winter reading list, chosen by our editors',
		preheader: 'Twelve books for long evenings, plus free shipping this week.'
	},
	{
		source: 'seconds-sale',
		publisher: 'kiln-ceramics',
		title: 'Studio seconds sale opens Friday',
		preheader: 'Small flaws, big savings. Mugs, bowls and planters from $12.'
	},
	{
		source: 'coast-trail',
		publisher: 'tidewater-outdoors',
		title: 'Pack list: three days on the coast trail',
		preheader: 'What our guides carry, and what they leave at home.'
	},
	// One public email for each brand whose promotion above stays subscribers only, so every
	// brand page has something to show. Published but never sent: nobody's inbox changes.
	{
		source: 'fenwick-chair',
		publisher: 'alder-oak',
		title: 'From one oak board: the Fenwick chair',
		preheader: 'Eleven hours at the bench, four joints, no screws.',
		visibility: 'public'
	},
	{
		source: 'spring-list',
		publisher: 'field-notes-press',
		title: 'New from the press: the spring list',
		preheader: 'Five books, set by hand and bound to last. Preorders ship in March.',
		visibility: 'public'
	},
	{
		source: 'celadon-notes',
		publisher: 'kiln-ceramics',
		title: 'Glaze notes: celadon, twelve ways',
		preheader: 'Twelve test tiles, one glaze, fired to 1,280 °C. Six made the cut.',
		visibility: 'public'
	},
	{
		source: 'low-tides',
		publisher: 'tidewater-outdoors',
		title: 'The lowest tides of the season',
		preheader: 'Four mornings to walk the reef, with times and heights for each.',
		visibility: 'public'
	},
	// The public pages e2e test's (issue 168): one it makes public, one that stays subscribers
	// only, whose title must never reach a public page.
	{
		source: 'coast-trail',
		publisher: 'public-pages-test-shop',
		title: 'Public pages check',
		preheader: 'Made public, then subscribers only again, by every test run.'
	},
	{
		source: 'seconds-sale',
		publisher: 'public-pages-test-shop',
		title: 'Followers only check',
		preheader: 'Never public.'
	}
] as const satisfies ReadonlyArray<{ publisher: SeedPublisher } & Record<string, string>>;

/**
 * A gallery template for each publisher with a designer, from that publisher's reviewed
 * promotion, and one promotion draft started from it, so the studio editor has something to
 * open (issue 42).
 */
export const seedTemplates = [
	{
		publisher: 'alder-oak',
		name: 'Seasonal collection',
		source: 'autumn-table',
		draft: 'New: walnut side table'
	},
	{
		publisher: 'northwind-coffee',
		name: 'Single origin release',
		source: 'guji',
		draft: 'Holiday blend preorder'
	},
	{
		publisher: 'core-flow-test-shop',
		name: 'Core flow template',
		source: 'autumn-table',
		draft: 'Core flow starter'
	}
] as const satisfies ReadonlyArray<
	{ publisher: SeedPublisher; source: (typeof seedPromotions)[number]['source'] } & Record<
		string,
		string
	>
>;

type SeedSubscriber = 'subscriberOne' | 'subscriberTwo';

/**
 * Who follows whom. `unfollowed` subscriptions are revoked after the sends below, so the
 * subscriber keeps what they received before unfollowing.
 */
export const seedSubscriptions: Record<
	SeedSubscriber,
	ReadonlyArray<{ publisher: SeedPublisher; unfollowed?: true }>
> = {
	// Every publisher but the e2e tests' own, whose sends would land in this inbox.
	subscriberOne: seedPublishers
		.filter((p) => p.category !== 'Testing')
		.map((p) => ({ publisher: p.slug })),
	subscriberTwo: [
		{ publisher: 'alder-oak' },
		{ publisher: 'northwind-coffee' },
		{ publisher: 'tidewater-outdoors', unfollowed: true }
	]
};

type DeliveryState = { read?: true; favorite?: true; archived?: true };

/**
 * Each send is one campaign of a promotion, `hoursAgo` before the seed runs, with each
 * recipient's state. Subscriber one's inbox matches the design mock data, across every folder.
 */
export const seedSends: ReadonlyArray<{
	promotion: (typeof seedPromotions)[number]['source'];
	hoursAgo: number;
	to: Partial<Record<SeedSubscriber, DeliveryState>>;
}> = [
	{ promotion: 'autumn-table', hoursAgo: 2, to: { subscriberOne: {}, subscriberTwo: {} } },
	{ promotion: 'guji', hoursAgo: 4, to: { subscriberOne: { favorite: true } } },
	{ promotion: 'stride-4', hoursAgo: 26, to: { subscriberOne: { read: true } } },
	{ promotion: 'reading-list', hoursAgo: 30, to: { subscriberOne: {} } },
	{
		promotion: 'seconds-sale',
		hoursAgo: 4 * 24,
		to: { subscriberOne: { read: true, favorite: true } }
	},
	{
		promotion: 'coast-trail',
		hoursAgo: 5 * 24,
		to: { subscriberOne: { read: true }, subscriberTwo: { read: true, favorite: true } }
	},
	{
		promotion: 'guji',
		hoursAgo: 42 * 24,
		to: {
			subscriberOne: { read: true, favorite: true, archived: true },
			subscriberTwo: { read: true, archived: true }
		}
	},
	{
		promotion: 'seconds-sale',
		hoursAgo: 51 * 24,
		to: { subscriberOne: { read: true, archived: true } }
	}
];
