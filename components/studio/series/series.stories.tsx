import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { FakeConvex } from '@/.storybook/fake-convex';
import type { Id } from '@/convex/_generated/dataModel';
import { momentOf } from '@/convex/lib/series';
import { PublishStatusLine } from '../publish-flow';
import { PublishPanel } from '../publish-panel';
import type { TemplateEditor } from '../use-template-editor';
import { NewSeries } from './new-series';
import { SeriesView, type Earlier, type Series } from './series-view';

// Series (issue 79, design 35 option 2): the studio page, New series, and approving an issue.

const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
const bench: Series = {
	_id: 'bench' as Id<'series'>,
	name: 'From the bench',
	rhythm: 'fortnight',
	time: '09:00',
	timeZone: here,
	lead: 5,
	paused: false,
	day: '2027-01-14',
	draftDay: '2027-01-09',
	after: ['2027-01-28', '2027-02-11', '2027-02-25'],
	missedDay: undefined,
	next: {
		templateId: 'draft' as Id<'templates'>,
		title: 'The Fenwick chair, start to finish',
		state: 'waiting',
		audience: 0,
		byTopic: false
	},
	tells: 'you'
};
const stock: Series = {
	...bench,
	_id: 'stock' as Id<'series'>,
	name: 'Ready to ship',
	rhythm: 'month',
	lead: 3,
	day: '2027-02-02',
	draftDay: '2027-01-30',
	after: ['2027-03-02', '2027-04-02', '2027-05-02'],
	next: null
};
const sent = (n: number, title: string, delivered: number | null, opened: number | null) => ({
	promotionId: `sent-${n}` as Id<'promotions'>,
	title,
	at: momentOf('2026-12-31', '09:00', here) - n * 14 * 24 * 60 * 60_000,
	status: 'published' as const,
	delivered,
	opened
});
const earlier: Earlier = [
	sent(0, 'Why we saw oak in winter', 18_310, 8423),
	{ ...sent(1, 'Three ways to join a leg', null, null), status: 'rejected' },
	sent(2, 'The board that became a bed', 17_450, 8376)
];
const done = async () => null;

function Page({ all }: { all: Series[] }) {
	const [open, setOpen] = useState(all[0]?._id);
	return (
		<div className="@container/main">
			<SeriesView
				all={all}
				open={all.find((s) => s._id === open)}
				onOpen={setOpen}
				earlier={open === bench._id ? earlier : []}
				onNew={() => {}}
				onPause={done}
				onRemove={done}
			/>
		</div>
	);
}
const withNext = (next: Partial<NonNullable<Series['next']>>, rest: Partial<Series> = {}) => [
	{ ...bench, ...rest, next: { ...bench.next!, ...next } },
	stock
];

const meta = { title: 'Series' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const NeedsApproval: Story = { render: () => <Page all={[bench, stock]} /> };
export const Approved: Story = {
	render: () => <Page all={withNext({ state: 'approved', audience: 18_400 })} />
};
export const InReview: Story = { render: () => <Page all={withNext({ state: 'review' })} /> };
export const NotLetThrough: Story = {
	render: () => <Page all={withNext({ state: 'rejected' })} />
};
export const Missed: Story = {
	render: () => <Page all={withNext({}, { missedDay: '2026-12-31' })} />
};
export const Paused: Story = { render: () => <Page all={withNext({}, { paused: true })} /> };
/** Someone else's series, kept in another time zone. */
export const NoDraftYet: Story = {
	render: () => <Page all={[{ ...stock, timeZone: 'Asia/Tokyo', tells: { name: 'Maya' } }]} />
};
export const Empty: Story = { render: () => <Page all={[]} /> };
export const New: Story = {
	render: () => (
		<NewSeries
			templates={[{ _id: 'letter' as Id<'templates'>, name: 'Workshop letter' }]}
			onCreate={async () => 'You already have a series with that name.'}
			onClose={() => {}}
		/>
	)
};

const editor = {
	draft: { html: '<h1>Oak</h1>', css: 'h1{color:#432}' },
	version: 1,
	status: { kind: 'saved' }
} as unknown as TemplateEditor;
const at = momentOf('2027-01-14', '09:00', here);
const campaign = {
	_id: 'campaign',
	status: 'scheduled',
	audience: 18_400,
	delivered: 0,
	revisionNumber: 1,
	draftChanged: false,
	startedAt: at,
	scheduledFor: at
};

/** What the editor shows of it: the button in its bar, and the notice under that. */
function Issue({ latest = null, issue = {} }: { latest?: unknown; issue?: object }) {
	const templateId = 'draft' as Id<'templates'>;
	return (
		<FakeConvex
			answers={{
				'topics:list': { followers: 18_400, chose: null, topics: [] },
				'assets:list': [],
				'campaigns:forDraft': {
					publisher: 'Alder & Oak',
					followers: 18_400,
					subject: '',
					preheader: '',
					visibility: 'subscribers',
					promotionId: 'promotion',
					latest,
					series: {
						_id: 'bench',
						name: 'From the bench',
						at,
						timeZone: here,
						paused: false,
						first: false,
						...issue
					}
				}
			}}
		>
			<div className="min-h-svh bg-muted/60">
				<div className="flex h-14 items-center justify-end px-3">
					<PublishPanel
						editor={editor}
						tailwind={{ css: '', compiled: null, problems: [] }}
						templateId={templateId}
						publisherId={'alder-oak' as Id<'publishers'>}
						onGoTo={() => {}}
						onShowStatic={() => {}}
					/>
				</div>
				<PublishStatusLine templateId={templateId} />
			</div>
		</FakeConvex>
	);
}

/** Open it: Continue leads through the date and the confirmation. */
export const Approving: Story = { render: () => <Issue /> };
export const ApprovedIssue: Story = { render: () => <Issue latest={campaign} /> };
export const IssueInReview: Story = {
	render: () => <Issue latest={{ ...campaign, status: 'review' }} />
};
export const IssueNotLetThrough: Story = {
	render: () => (
		<Issue
			latest={{ ...campaign, status: 'rejected', rejectedReason: 'Spam or misleading' }}
			issue={{ timeZone: 'Asia/Tokyo' }}
		/>
	)
};
export const IssuePaused: Story = { render: () => <Issue issue={{ paused: true }} /> };
