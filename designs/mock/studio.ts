// Mock content for the designer studio designs. The studio belongs to one publisher.
import { promotions, publishers, type Promotion } from './data';

export const studioPublisher = publishers.alderOak;

export const publicationStatuses = [
	'draft',
	'scheduled',
	'publishing',
	'published',
	'paused',
	'failed'
] as const;
export type PublicationStatus = (typeof publicationStatuses)[number];

export type StudioTemplate = {
	id: string;
	name: string;
	/** Sample promotion standing in for the template's content and preview. */
	source: Promotion;
	updated: string;
	usedIn: number;
};

export const templates: StudioTemplate[] = [
	{
		id: 't1',
		name: 'Seasonal collection',
		source: promotions.autumnTable,
		updated: '2 hours ago',
		usedIn: 4
	},
	{
		id: 't2',
		name: 'Product launch, dark',
		source: promotions.stride4,
		updated: 'Yesterday',
		usedIn: 2
	},
	{
		id: 't3',
		name: 'Sale announcement',
		source: promotions.secondsSale,
		updated: 'Oct 6',
		usedIn: 3
	},
	{ id: 't4', name: 'Long read', source: promotions.readingList, updated: 'Sep 28', usedIn: 1 },
	{ id: 't5', name: 'Single product story', source: promotions.guji, updated: 'Sep 14', usedIn: 0 },
	{ id: 't6', name: 'Field guide', source: promotions.coastTrail, updated: 'Aug 30', usedIn: 1 }
];

export type StudioPromotion = {
	id: string;
	title: string;
	status: PublicationStatus;
	template: StudioTemplate;
	/** Followers eligible when it was (or will be) sent; unknown for drafts. */
	audience: number | null;
	delivered: number | null;
	/** The date that matters for this status, already worded. */
	when: string;
	updated: string;
	/** Why it needs attention, for paused and failed. */
	note?: string;
};

export const studioPromotions: StudioPromotion[] = [
	{
		id: 'p1',
		title: 'Holiday gift guide',
		status: 'draft',
		template: templates[0],
		audience: null,
		delivered: null,
		when: 'Edited 20 minutes ago',
		updated: '20 min ago'
	},
	{
		id: 'p2',
		title: 'Workshop open day',
		status: 'draft',
		template: templates[3],
		audience: null,
		delivered: null,
		when: 'Edited yesterday',
		updated: 'Yesterday',
		note: '2 checks to fix before publishing'
	},
	{
		id: 'p3',
		title: 'New: walnut side table',
		status: 'draft',
		template: templates[4],
		audience: null,
		delivered: null,
		when: 'Edited Oct 7',
		updated: 'Oct 7'
	},
	{
		id: 'p4',
		title: 'Black Friday early access',
		status: 'scheduled',
		template: templates[2],
		audience: 18400,
		delivered: null,
		when: 'Goes out Nov 24, 8:00 AM',
		updated: 'Oct 9'
	},
	{
		id: 'p5',
		title: 'Winter care for oak',
		status: 'scheduled',
		template: templates[3],
		audience: 18400,
		delivered: null,
		when: 'Goes out Oct 14, 9:30 AM',
		updated: 'Oct 8'
	},
	{
		id: 'p6',
		title: 'The Autumn Table: 20% off solid oak dining',
		status: 'publishing',
		template: templates[0],
		audience: 18400,
		delivered: 11250,
		when: 'Started 10:24 AM today',
		updated: 'Today'
	},
	{
		id: 'p7',
		title: 'How we finish a tabletop',
		status: 'published',
		template: templates[3],
		audience: 18120,
		delivered: 18120,
		when: 'Published Oct 6',
		updated: 'Oct 6'
	},
	{
		id: 'p8',
		title: 'Meet the makers',
		status: 'published',
		template: templates[5],
		audience: 17890,
		delivered: 17890,
		when: 'Published Sep 22',
		updated: 'Sep 22'
	},
	{
		id: 'p9',
		title: 'Summer clearance, last days',
		status: 'paused',
		template: templates[2],
		audience: 17400,
		delivered: 6100,
		when: 'Paused Aug 30',
		updated: 'Aug 30',
		note: 'Paused by you at 35% delivered'
	},
	{
		id: 'p10',
		title: 'Showroom reopening',
		status: 'failed',
		template: templates[1],
		audience: 17650,
		delivered: 0,
		when: 'Failed Sep 3',
		updated: 'Sep 3',
		note: 'An image went missing after the template changed'
	}
];

export const countByStatus = (status: PublicationStatus) =>
	studioPromotions.filter((p) => p.status === status).length;

const number = new Intl.NumberFormat('en');
export const formatCount = (value: number | null) => (value === null ? '—' : number.format(value));
