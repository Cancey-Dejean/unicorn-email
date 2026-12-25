import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { FakeConvex } from '@/.storybook/fake-convex';
import { SidebarProvider } from '@/components/ui/sidebar';
import { dayOf } from '@/convex/lib/reportRouting';
import { ModeratorInbox } from './moderator-inbox';

// The Moderator inbox (design 38): for a brand's moderator, a Site Moderator, and someone who does
// both; with reports, and with none.

const hour = 60 * 60_000;
const day = 24 * hour;
const now = Date.now();
const today = dayOf(now);
const long = 'Free chairs for everyone who opens this promotion before the end of the month';

const cases = [
	{
		_id: 'c1',
		promotionId: 'p1',
		title: 'The Autumn Table',
		removed: false,
		templateId: 't1',
		status: 'open',
		dueDay: today + day,
		reasons: [
			{ reason: 'Wrong price or offer', count: 4 },
			{ reason: 'Broken or hard to read', count: 1 }
		],
		events: [
			{ kind: 'reports', at: today - 2 * day, reason: 'Wrong price or offer', count: 4 },
			{ kind: 'reports', at: today - day, reason: 'Broken or hard to read', count: 1 }
		]
	},
	{
		_id: 'c2',
		promotionId: 'p2',
		title: long,
		removed: false,
		status: 'open',
		dueDay: today + 3 * day,
		reasons: [{ reason: 'Not what I followed for', count: 1 }],
		events: [{ kind: 'reports', at: today, reason: 'Not what I followed for', count: 1 }]
	},
	{
		_id: 'c3',
		promotionId: 'p3',
		title: 'Workshop open day',
		removed: false,
		status: 'closed',
		dueDay: today - 5 * day,
		reasons: [{ reason: 'Broken or hard to read', count: 3 }],
		events: [
			{ kind: 'reports', at: today - 9 * day, reason: 'Broken or hard to read', count: 3 },
			{
				kind: 'closed',
				at: today - 8 * day,
				by: 'Theo Barros',
				reply: 'The map was too wide on phones. Fixed for everyone who got it.'
			}
		]
	},
	{
		_id: 'c4',
		promotionId: 'p4',
		title: 'Last call: free delivery',
		removed: true,
		status: 'decided',
		dueDay: today - 9 * day,
		reasons: [{ reason: 'Wrong price or offer', count: 5 }],
		events: [
			{ kind: 'reports', at: today - 12 * day, reason: 'Wrong price or offer', count: 5 },
			{ kind: 'closed', at: today - 11 * day, by: 'Theo Barros', reply: 'It’s free over $500.' },
			{ kind: 'escalated', at: today - 10 * day, why: 'more' },
			{ kind: 'decided', at: today - 9 * day, outcome: 'removed' }
		]
	}
];

const brand = { publisherId: 'lumen', publisher: 'Lumen Running', verified: true };
const html = '<h1>Stride 4</h1><p>Buy one pair, get one free.</p>';
const queue = [
	{
		...brand,
		kind: 'reported',
		since: now - hour,
		title: 'Stride 4 is here',
		promotionId: 'p5',
		why: ['3 reports: Scam or misleading (2), Impersonation (1)'],
		notes: ['The “free pair” link asks for a card number.', 'This isn’t the real Lumen shop.'],
		html,
		css: ''
	},
	{
		...brand,
		kind: 'reported',
		since: now - 5 * hour,
		title: 'New harvest: Guji',
		publisher: 'Northwind Coffee',
		promotionId: 'p6',
		why: ['5 reports: Wrong price or offer (5)'],
		fromBrand: {
			why: 'The brand closed it, then 3 more readers reported it',
			wrote: { text: 'The price is per 250 g bag.', by: 'Ines Okafor', at: now - 2 * day }
		},
		html,
		css: ''
	},
	{
		...brand,
		kind: 'held',
		since: now - 2 * day,
		title: long,
		publisher: 'Kiln Ceramics',
		promotionId: 'p7',
		campaignId: 'k1',
		verified: false,
		why: ['Kiln Ceramics isn’t verified yet'],
		send: { followers: 1240 },
		html,
		css: ''
	}
];
const verification = {
	...brand,
	kind: 'verification',
	since: now - 3 * day,
	title: 'Paper Lantern Books',
	publisher: 'Paper Lantern Books',
	why: ['They asked to be verified'],
	verification: {
		domain: 'paperlantern.example',
		foundBy: 'dns',
		foundAt: now - 3 * day,
		sent: 4
	}
};

const settled = [
	{
		...brand,
		key: 's1',
		at: now - day,
		promotionId: 'p8',
		title: 'Win a year of shoes',
		action: 'promotion.removed',
		by: 'Riley Chen',
		reason: 'Scam or misleading',
		note: 'The link goes to another shop.',
		canRestore: true
	},
	{
		...brand,
		key: 's2',
		at: now - 2 * day,
		promotionId: 'p3',
		title: 'Workshop open day',
		publisher: 'Alder & Oak',
		action: 'case.closed',
		by: 'Theo Barros',
		note: 'The map was too wide on phones.',
		canRestore: false
	}
];

type Props = {
	brand: boolean;
	site: boolean;
	superAdmin: boolean;
	empty?: boolean;
	role?: string;
};

function Page({ empty = false, role = 'moderator', ...props }: Props) {
	return (
		<FakeConvex
			signedIn
			answers={{
				'studio:publishers': [{ _id: 'alder-oak', name: 'Alder & Oak', slug: 'alder-oak', role }],
				'studio:published': { title: 'The Autumn Table', html, css: '' },
				'studio:interactiveLink': null,
				'moderation:cases': empty ? [] : cases,
				'moderation:waiting': empty ? 0 : 2,
				'moderation:settled': empty ? [] : settled,
				'admin:queue': empty ? [] : props.superAdmin ? [...queue, verification] : queue,
				'admin:contentLink': null,
				'admin:interactiveLink': null
			}}
		>
			<SidebarProvider
				className="h-svh flex-col"
				style={{ '--header-height': 'calc(var(--spacing) * 12)' } as React.CSSProperties}
			>
				<ModeratorInbox {...props} />
			</SidebarProvider>
		</FakeConvex>
	);
}

const meta = { title: 'Moderation/Inbox', component: Page } satisfies Meta<typeof Page>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Brand: Story = { args: { brand: true, site: false, superAdmin: false } };
export const BrandWithNone: Story = {
	args: { brand: true, site: false, superAdmin: false, empty: true }
};
/** Working as a brand they only design for. */
export const BrandTheyDesignFor: Story = {
	args: { brand: true, site: false, superAdmin: false, role: 'designer' }
};
export const Site: Story = { args: { brand: false, site: true, superAdmin: false } };
export const SiteWithNone: Story = {
	args: { brand: false, site: true, superAdmin: false, empty: true }
};
export const BothRoles: Story = { args: { brand: true, site: true, superAdmin: true } };
