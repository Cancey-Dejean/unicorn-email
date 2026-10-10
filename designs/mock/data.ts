// Mock content for design work. Not used by the app.

export type Delivery = {
	id: number;
	publisher: string;
	initials: string;
	/** Gradient standing in for the publisher's artwork. */
	art: string;
	title: string;
	preheader: string;
	date: string;
	group: string;
	unread: boolean;
	favorite: boolean;
};

export const deliveries: Delivery[] = [
	{
		id: 1,
		publisher: 'Alder & Oak',
		initials: 'AO',
		art: 'bg-linear-to-br from-amber-200 to-orange-400',
		title: 'The Autumn Table: 20% off solid oak dining',
		preheader: 'Six new pieces, made to order and delivered before the holidays.',
		date: '10:24 AM',
		group: 'Today',
		unread: true,
		favorite: false
	},
	{
		id: 2,
		publisher: 'Northwind Coffee',
		initials: 'NC',
		art: 'bg-linear-to-br from-stone-300 to-stone-600',
		title: 'New harvest: Ethiopia Guji is back',
		preheader: 'Bright, floral and limited to 400 bags. Subscribers get first pour.',
		date: '8:02 AM',
		group: 'Today',
		unread: true,
		favorite: true
	},
	{
		id: 3,
		publisher: 'Lumen Running',
		initials: 'LR',
		art: 'bg-linear-to-br from-lime-200 to-emerald-500',
		title: 'Meet the Stride 4',
		preheader: 'Lighter foam, wider toe box, same 30-day road test.',
		date: 'Yesterday',
		group: 'Yesterday',
		unread: false,
		favorite: false
	},
	{
		id: 4,
		publisher: 'Field Notes Press',
		initials: 'FN',
		art: 'bg-linear-to-br from-sky-200 to-indigo-500',
		title: 'Winter reading list, chosen by our editors',
		preheader: 'Twelve books for long evenings, plus free shipping this week.',
		date: 'Yesterday',
		group: 'Yesterday',
		unread: true,
		favorite: false
	},
	{
		id: 5,
		publisher: 'Kiln Ceramics',
		initials: 'KC',
		art: 'bg-linear-to-br from-rose-200 to-rose-500',
		title: 'Studio seconds sale opens Friday',
		preheader: 'Small flaws, big savings. Mugs, bowls and planters from $12.',
		date: 'Oct 8',
		group: 'Earlier this week',
		unread: false,
		favorite: true
	},
	{
		id: 6,
		publisher: 'Tidewater Outdoors',
		initials: 'TO',
		art: 'bg-linear-to-br from-teal-200 to-cyan-600',
		title: 'Pack list: three days on the coast trail',
		preheader: 'What our guides carry, and what they leave at home.',
		date: 'Oct 7',
		group: 'Earlier this week',
		unread: false,
		favorite: false
	},
	{
		id: 7,
		publisher: 'Alder & Oak',
		initials: 'AO',
		art: 'bg-linear-to-br from-amber-200 to-orange-400',
		title: 'How we finish a tabletop',
		preheader: 'Four coats of hardwax oil and a week of patience.',
		date: 'Oct 6',
		group: 'Earlier this week',
		unread: false,
		favorite: false
	}
];

export const publishers = [...new Set(deliveries.map((d) => d.publisher))];

/** Deliveries bucketed by their date group, in list order. */
export const deliveryGroups = deliveries.reduce<{ label: string; items: Delivery[] }[]>(
	(groups, delivery) => {
		const last = groups.at(-1);
		if (last?.label === delivery.group) last.items.push(delivery);
		else groups.push({ label: delivery.group, items: [delivery] });
		return groups;
	},
	[]
);

export const unreadCount = deliveries.filter((d) => d.unread).length;
export const favoriteCount = deliveries.filter((d) => d.favorite).length;
