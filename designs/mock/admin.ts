// Mock content for the admin designs: every publisher on the platform, what they have published,
// and the audit log of what admins have done.
import {
	promotions,
	publishers,
	suggestedPublishers,
	type Promotion,
	type Publisher
} from './data';

export const publisherStatuses = ['pending', 'approved', 'suspended'] as const;
export type PublisherStatus = (typeof publisherStatuses)[number];

export type AdminPublisher = {
	publisher: Publisher;
	status: PublisherStatus;
	/** When they entered this status, worded to follow "since" or "applied". */
	since: string;
	/** Why, for a suspended publisher. */
	reason?: string;
};

export type AdminPromotion = {
	id: string;
	promotion: Promotion;
	status: 'live' | 'removed';
	published: string;
	delivered: number;
	/** Subscriber reports against it. */
	reports: number;
	/** Why, once taken down. */
	reason?: string;
};

export const auditActions = {
	approved: 'approved',
	suspended: 'suspended',
	reinstated: 'reinstated',
	removed: 'took down',
	restored: 'restored'
} as const;
export type AuditAction = keyof typeof auditActions;

export type AuditEvent = {
	id: number;
	/** Admin who did it. */
	actor: string;
	action: AuditAction;
	/** Publisher or promotion acted on. */
	target: string;
	/** Publisher it concerns: the target itself, or the promotion's publisher. */
	publisherSlug: string;
	reason?: string;
	note?: string;
	time: string;
	/** Date bucket shown as a heading. */
	day: string;
};

/** Reasons offered when suspending a publisher or taking down a promotion. */
export const reasons = [
	'Spam or misleading',
	'Harmful or unsafe content',
	'Impersonation',
	'Legal request',
	'Other'
] as const;

export const admin = { name: 'Morgan Reyes', initials: 'MR' };

const [saltmarsh, ostrea, fernhouse, paperLantern, highline, copperPot] = suggestedPublishers;

export const adminPublishers: AdminPublisher[] = [
	{ publisher: copperPot, status: 'pending', since: 'today' },
	{ publisher: paperLantern, status: 'pending', since: 'yesterday' },
	{ publisher: publishers.alderOak, status: 'approved', since: 'Mar 4' },
	{ publisher: publishers.northwind, status: 'approved', since: 'Mar 18' },
	{ publisher: publishers.lumen, status: 'approved', since: 'Apr 2' },
	{ publisher: publishers.fieldNotes, status: 'approved', since: 'May 21' },
	{ publisher: publishers.kiln, status: 'approved', since: 'Jun 9' },
	{ publisher: publishers.tidewater, status: 'approved', since: 'Jul 15' },
	{ publisher: saltmarsh, status: 'approved', since: 'Aug 1' },
	{ publisher: ostrea, status: 'approved', since: 'Aug 27' },
	{ publisher: fernhouse, status: 'approved', since: 'Sep 30' },
	{
		publisher: highline,
		status: 'suspended',
		since: 'Oct 2',
		reason: 'Spam or misleading'
	}
];

export const adminPromotions: AdminPromotion[] = [
	{
		id: 'a1',
		promotion: promotions.autumnTable,
		status: 'live',
		published: 'Today',
		delivered: 18400,
		reports: 0
	},
	{
		id: 'a2',
		promotion: promotions.guji,
		status: 'live',
		published: 'Today',
		delivered: 9200,
		reports: 0
	},
	{
		id: 'a3',
		promotion: promotions.stride4,
		status: 'live',
		published: 'Yesterday',
		delivered: 41250,
		reports: 3
	},
	{
		id: 'a4',
		promotion: promotions.readingList,
		status: 'live',
		published: 'Yesterday',
		delivered: 6300,
		reports: 0
	},
	{
		id: 'a5',
		promotion: promotions.secondsSale,
		status: 'removed',
		published: 'Oct 8',
		delivered: 2750,
		reports: 5,
		reason: 'Spam or misleading'
	},
	{
		id: 'a6',
		promotion: promotions.coastTrail,
		status: 'live',
		published: 'Oct 7',
		delivered: 12900,
		reports: 0
	}
];

export const auditEvents: AuditEvent[] = [
	{
		id: 6,
		actor: admin.name,
		action: 'removed',
		target: promotions.secondsSale.title,
		publisherSlug: publishers.kiln.slug,
		reason: 'Spam or misleading',
		note: 'Prices in the promotion did not match the sale page.',
		time: '9:12 AM',
		day: 'Today'
	},
	{
		id: 5,
		actor: admin.name,
		action: 'suspended',
		target: highline.name,
		publisherSlug: highline.slug,
		reason: 'Spam or misleading',
		note: 'Three promotions in one day after a warning.',
		time: '11:05 AM',
		day: 'Oct 2'
	},
	{
		id: 4,
		actor: 'Priya Nair',
		action: 'approved',
		target: fernhouse.name,
		publisherSlug: fernhouse.slug,
		time: '4:40 PM',
		day: 'Sep 30'
	},
	{
		id: 3,
		actor: 'Priya Nair',
		action: 'restored',
		target: promotions.coastTrail.title,
		publisherSlug: publishers.tidewater.slug,
		time: '2:18 PM',
		day: 'Sep 12'
	},
	{
		id: 2,
		actor: 'Priya Nair',
		action: 'removed',
		target: promotions.coastTrail.title,
		publisherSlug: publishers.tidewater.slug,
		reason: 'Legal request',
		time: '10:31 AM',
		day: 'Sep 12'
	},
	{
		id: 1,
		actor: admin.name,
		action: 'approved',
		target: ostrea.name,
		publisherSlug: ostrea.slug,
		time: '9:02 AM',
		day: 'Aug 27'
	}
];
