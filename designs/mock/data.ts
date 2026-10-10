// Mock content for design work. Not used by the app.
import type { PromotionSource } from '$lib/promotion-document.js';
import autumnTableCss from './promotions/autumn-table.compiled.css?raw';
import autumnTableHtml from './promotions/autumn-table.html?raw';
import coastTrailCss from './promotions/coast-trail.css?raw';
import coastTrailHtml from './promotions/coast-trail.html?raw';
import gujiCss from './promotions/guji.css?raw';
import gujiHtml from './promotions/guji.html?raw';
import readingListCss from './promotions/reading-list.css?raw';
import readingListHtml from './promotions/reading-list.html?raw';
import secondsSaleCss from './promotions/seconds-sale.compiled.css?raw';
import secondsSaleHtml from './promotions/seconds-sale.html?raw';
import stride4Css from './promotions/stride-4.compiled.css?raw';
import stride4Html from './promotions/stride-4.html?raw';

export type Publisher = {
	slug: string;
	name: string;
	initials: string;
	/** Gradient standing in for the publisher's artwork. */
	art: string;
	verified: boolean;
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

const publisher = (slug: string, name: string, initials: string, art: string, verified = true) =>
	({ slug, name, initials, art: `bg-linear-to-br ${art}`, verified }) satisfies Publisher;

export const publishers = {
	alderOak: publisher('alder-oak', 'Alder & Oak', 'AO', 'from-amber-200 to-orange-400'),
	northwind: publisher('northwind-coffee', 'Northwind Coffee', 'NC', 'from-stone-300 to-stone-600'),
	lumen: publisher('lumen-running', 'Lumen Running', 'LR', 'from-lime-200 to-emerald-500'),
	fieldNotes: publisher(
		'field-notes-press',
		'Field Notes Press',
		'FN',
		'from-sky-200 to-indigo-500'
	),
	kiln: publisher('kiln-ceramics', 'Kiln Ceramics', 'KC', 'from-rose-200 to-rose-500', false),
	tidewater: publisher(
		'tidewater-outdoors',
		'Tidewater Outdoors',
		'TO',
		'from-teal-200 to-cyan-600'
	)
};

export const publisherNames = Object.values(publishers).map((p) => p.name);

export const promotions = {
	autumnTable: {
		slug: 'autumn-table',
		publisher: publishers.alderOak,
		title: 'The Autumn Table: 20% off solid oak dining',
		preheader: 'Six new pieces, made to order and delivered before the holidays.',
		authoredWith: 'tailwind',
		html: autumnTableHtml,
		css: autumnTableCss
	},
	guji: {
		slug: 'guji',
		publisher: publishers.northwind,
		title: 'New harvest: Ethiopia Guji is back',
		preheader: 'Bright, floral and limited to 400 bags. Subscribers get first pour.',
		authoredWith: 'css',
		html: gujiHtml,
		css: gujiCss
	},
	stride4: {
		slug: 'stride-4',
		publisher: publishers.lumen,
		title: 'Meet the Stride 4',
		preheader: 'Lighter foam, wider toe box, same 30-day road test.',
		authoredWith: 'tailwind',
		html: stride4Html,
		css: stride4Css
	},
	// Long content: scrolls well past one screen in both the pane and the immersive view.
	readingList: {
		slug: 'reading-list',
		publisher: publishers.fieldNotes,
		title: 'Winter reading list, chosen by our editors',
		preheader: 'Twelve books for long evenings, plus free shipping this week.',
		authoredWith: 'css',
		html: readingListHtml,
		css: readingListCss
	},
	secondsSale: {
		slug: 'seconds-sale',
		publisher: publishers.kiln,
		title: 'Studio seconds sale opens Friday',
		preheader: 'Small flaws, big savings. Mugs, bowls and planters from $12.',
		authoredWith: 'tailwind',
		html: secondsSaleHtml,
		css: secondsSaleCss
	},
	coastTrail: {
		slug: 'coast-trail',
		publisher: publishers.tidewater,
		title: 'Pack list: three days on the coast trail',
		preheader: 'What our guides carry, and what they leave at home.',
		authoredWith: 'css',
		html: coastTrailHtml,
		css: coastTrailCss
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
