// Mock content for design work. Not used by the app.
import type { PromotionSource } from '@/lib/promotion-document';
import { sources } from './promotions/sources.generated';

export type Publisher = {
	slug: string;
	name: string;
	initials: string;
	/** Gradient standing in for the publisher's artwork. */
	art: string;
	verified: boolean;
	category: string;
	description: string;
	followers: number;
	/** How often they publish, in their own words. */
	cadence: string;
};

export type Promotion = PromotionSource & {
	slug: string;
	publisher: Publisher;
	title: string;
	preheader: string;
	/** How the designer wrote it; Tailwind sources are compiled by `promotions/compile.mjs`. */
	authoredWith: 'tailwind' | 'css';
};

export type Delivery = {
	id: number;
	promotion: Promotion;
	// Flattened from the promotion and its publisher for convenience in list rows.
	publisher: string;
	initials: string;
	art: string;
	title: string;
	preheader: string;
	date: string;
	/** Date bucket shown as a list heading. */
	group: string;
	unread: boolean;
	favorite: boolean;
	archived: boolean;
};

const publisher = (
	slug: string,
	name: string,
	initials: string,
	art: string,
	profile: Pick<Publisher, 'category' | 'description' | 'followers' | 'cadence'> & {
		verified?: boolean;
	}
) =>
	({
		slug,
		name,
		initials,
		art: `bg-linear-to-br ${art}`,
		verified: true,
		...profile
	}) satisfies Publisher;

/** Publishers the mock subscriber follows. */
export const publishers = {
	alderOak: publisher('alder-oak', 'Alder & Oak', 'AO', 'from-amber-200 to-orange-400', {
		category: 'Home',
		description: 'Solid wood furniture, made to order in small batches.',
		followers: 18400,
		cadence: 'About twice a month'
	}),
	northwind: publisher(
		'northwind-coffee',
		'Northwind Coffee',
		'NC',
		'from-stone-300 to-stone-600',
		{
			category: 'Food & drink',
			description: 'Single-origin coffee roasted weekly, with first access for followers.',
			followers: 9200,
			cadence: 'Weekly'
		}
	),
	lumen: publisher('lumen-running', 'Lumen Running', 'LR', 'from-lime-200 to-emerald-500', {
		category: 'Sport',
		description: 'Road and trail running shoes with a 30-day road test.',
		followers: 41250,
		cadence: 'A few times a month'
	}),
	fieldNotes: publisher(
		'field-notes-press',
		'Field Notes Press',
		'FN',
		'from-sky-200 to-indigo-500',
		{
			category: 'Books',
			description: 'An independent press publishing essays, nature writing and fiction.',
			followers: 6300,
			cadence: 'Monthly'
		}
	),
	kiln: publisher('kiln-ceramics', 'Kiln Ceramics', 'KC', 'from-rose-200 to-rose-500', {
		category: 'Home',
		description: 'Hand-thrown tableware from a four-person studio.',
		followers: 2750,
		cadence: 'Occasionally',
		verified: false
	}),
	tidewater: publisher(
		'tidewater-outdoors',
		'Tidewater Outdoors',
		'TO',
		'from-teal-200 to-cyan-600',
		{
			category: 'Outdoors',
			description: 'Guided coastal walks and the kit our guides actually carry.',
			followers: 12900,
			cadence: 'Twice a month'
		}
	)
};

/** Publishers the mock subscriber could follow, shown in Discover. */
export const suggestedPublishers: Publisher[] = [
	publisher('saltmarsh-bakery', 'Saltmarsh Bakery', 'SB', 'from-yellow-100 to-amber-400', {
		category: 'Food & drink',
		description: 'Sourdough, laminated pastry and a monthly bake-along.',
		followers: 5100,
		cadence: 'Weekly'
	}),
	publisher('ostrea-bikes', 'Ostrea Bikes', 'OB', 'from-zinc-300 to-zinc-600', {
		category: 'Sport',
		description: 'Steel commuter and touring bikes, built to be repaired.',
		followers: 22800,
		cadence: 'Monthly'
	}),
	publisher('fernhouse', 'Fernhouse Plants', 'FP', 'from-green-200 to-green-600', {
		category: 'Home',
		description: 'House plants by post, with care notes for each season.',
		followers: 31400,
		cadence: 'Twice a month'
	}),
	publisher('paper-lantern', 'Paper Lantern Books', 'PL', 'from-orange-100 to-red-400', {
		category: 'Books',
		description: 'Translated fiction in small, well-made editions.',
		followers: 3900,
		cadence: 'Monthly',
		verified: false
	}),
	publisher('highline-gear', 'Highline Gear', 'HG', 'from-slate-300 to-blue-600', {
		category: 'Outdoors',
		description: 'Lightweight tents and packs tested above the snowline.',
		followers: 57200,
		cadence: 'A few times a month'
	}),
	publisher('copper-pot', 'Copper Pot Kitchen', 'CP', 'from-orange-200 to-amber-600', {
		category: 'Food & drink',
		description: 'Cookware that lasts, plus one good recipe with every launch.',
		followers: 14600,
		cadence: 'Twice a month'
	})
];

export const followedPublishers: Publisher[] = Object.values(publishers);
export const allPublishers: Publisher[] = [...followedPublishers, ...suggestedPublishers];
export const publisherCategories = [...new Set(allPublishers.map((p) => p.category))];

export const publisherNames = Object.values(publishers).map((p) => p.name);

export const promotions = {
	autumnTable: {
		slug: 'autumn-table',
		publisher: publishers.alderOak,
		title: 'The Autumn Table: 20% off solid oak dining',
		preheader: 'Six new pieces, made to order and delivered before the holidays.',
		authoredWith: 'tailwind',
		...sources['autumn-table']
	},
	guji: {
		slug: 'guji',
		publisher: publishers.northwind,
		title: 'New harvest: Ethiopia Guji is back',
		preheader: 'Bright, floral and limited to 400 bags. Subscribers get first pour.',
		authoredWith: 'css',
		...sources['guji']
	},
	stride4: {
		slug: 'stride-4',
		publisher: publishers.lumen,
		title: 'Meet the Stride 4',
		preheader: 'Lighter foam, wider toe box, same 30-day road test.',
		authoredWith: 'tailwind',
		...sources['stride-4']
	},
	// Long content: scrolls well past one screen in both the pane and the immersive view.
	readingList: {
		slug: 'reading-list',
		publisher: publishers.fieldNotes,
		title: 'Winter reading list, chosen by our editors',
		preheader: 'Twelve books for long evenings, plus free shipping this week.',
		authoredWith: 'css',
		...sources['reading-list']
	},
	secondsSale: {
		slug: 'seconds-sale',
		publisher: publishers.kiln,
		title: 'Studio seconds sale opens Friday',
		preheader: 'Small flaws, big savings. Mugs, bowls and planters from $12.',
		authoredWith: 'tailwind',
		...sources['seconds-sale']
	},
	coastTrail: {
		slug: 'coast-trail',
		publisher: publishers.tidewater,
		title: 'Pack list: three days on the coast trail',
		preheader: 'What our guides carry, and what they leave at home.',
		authoredWith: 'css',
		...sources['coast-trail']
	},
	// One public email per brand (the brand pages, issue 167), for those whose other sample stays
	// subscribers only.
	fenwickChair: {
		slug: 'fenwick-chair',
		publisher: publishers.alderOak,
		title: 'From one oak board: the Fenwick chair',
		preheader: 'Eleven hours at the bench, four joints, no screws.',
		authoredWith: 'css',
		...sources['fenwick-chair']
	},
	springList: {
		slug: 'spring-list',
		publisher: publishers.fieldNotes,
		title: 'New from the press: the spring list',
		preheader: 'Five books, set by hand and bound to last. Preorders ship in March.',
		authoredWith: 'css',
		...sources['spring-list']
	},
	celadonNotes: {
		slug: 'celadon-notes',
		publisher: publishers.kiln,
		title: 'Glaze notes: celadon, twelve ways',
		preheader: 'Twelve test tiles, one glaze, fired to 1,280 °C. Six made the cut.',
		authoredWith: 'css',
		...sources['celadon-notes']
	},
	lowTides: {
		slug: 'low-tides',
		publisher: publishers.tidewater,
		title: 'The lowest tides of the season',
		preheader: 'Four mornings to walk the reef, with times and heights for each.',
		authoredWith: 'css',
		...sources['low-tides']
	}
} satisfies Record<string, Promotion>;

export const promotionList: Promotion[] = Object.values(promotions);

let nextId = 1;
function deliver(
	promotion: Promotion,
	date: string,
	group: string,
	state: Partial<Pick<Delivery, 'unread' | 'favorite' | 'archived'>> = {}
): Delivery {
	return {
		id: nextId++,
		promotion,
		publisher: promotion.publisher.name,
		initials: promotion.publisher.initials,
		art: promotion.publisher.art,
		title: promotion.title,
		preheader: promotion.preheader,
		date,
		group,
		unread: false,
		favorite: false,
		archived: false,
		...state
	};
}

/** Everything delivered to the mock subscriber, newest first, including archived items. */
export const allDeliveries: Delivery[] = [
	deliver(promotions.autumnTable, '10:24 AM', 'Today', { unread: true }),
	deliver(promotions.guji, '8:02 AM', 'Today', { unread: true, favorite: true }),
	deliver(promotions.stride4, 'Yesterday', 'Yesterday'),
	deliver(promotions.readingList, 'Yesterday', 'Yesterday', { unread: true }),
	deliver(promotions.secondsSale, 'Oct 8', 'Earlier this week', { favorite: true }),
	deliver(promotions.coastTrail, 'Oct 7', 'Earlier this week'),
	deliver(promotions.guji, 'Sep 12', 'September', { archived: true, favorite: true }),
	deliver(promotions.secondsSale, 'Sep 3', 'September', { archived: true })
];

/** The inbox: everything not archived. */
export const deliveries = allDeliveries.filter((d) => !d.archived);
export const archivedDeliveries = allDeliveries.filter((d) => d.archived);
export const favoriteDeliveries = allDeliveries.filter((d) => d.favorite);

/** Buckets deliveries by their date group, keeping list order. */
export function groupByDate(items: Delivery[]) {
	return items.reduce<{ label: string; items: Delivery[] }[]>((groups, delivery) => {
		const last = groups.at(-1);
		if (last?.label === delivery.group) last.items.push(delivery);
		else groups.push({ label: delivery.group, items: [delivery] });
		return groups;
	}, []);
}

export const deliveryGroups = groupByDate(deliveries);

export const unreadCount = deliveries.filter((d) => d.unread).length;
export const favoriteCount = favoriteDeliveries.length;

/** "Promotion from Alder & Oak: The Autumn Table…", the accessible name for a promotion frame. */
export const frameTitle = (promotion: Promotion) =>
	`Promotion from ${promotion.publisher.name}: ${promotion.title}`;
