import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { FakeConvex } from '@/.storybook/fake-convex';
import type { Id } from '@/convex/_generated/dataModel';
import type { SubjectTestReport } from './report/subject-test';
import { PublishPanel } from './publish-panel';
import { ReportFor } from './report/promotion-report';
import type { TemplateEditor } from './use-template-editor';

// Testing two subjects (issue 79, design 34 option 1): the Publish panel, its status, the report.

const hour = 60 * 60_000;
const now = Date.now();
const publisherId = 'alder-oak' as Id<'publishers'>;
const titles = ['The autumn table', 'Solid oak, made to order, and 20% off'];

const editor = {
	draft: { html: '<h1>Autumn</h1>', css: 'h1{color:#432}' },
	version: 1,
	status: { kind: 'saved' }
} as unknown as TemplateEditor;

function Panel({
	followers = 18_400,
	latest = null,
	topics = []
}: {
	followers?: number;
	latest?: unknown;
	topics?: unknown[];
}) {
	return (
		<FakeConvex
			answers={{
				'topics:list': { followers, chose: null, topics },
				'topics:audience': { total: 300, everything: 100 },
				'assets:list': [],
				'campaigns:forDraft': {
					publisher: 'Alder & Oak',
					followers,
					subject: titles[0],
					preheader: 'Six pieces for the season',
					visibility: 'subscribers',
					promotionId: 'promotion',
					latest
				}
			}}
		>
			<div className="flex justify-end p-4">
				<PublishPanel
					editor={editor}
					tailwind={{ css: '', compiled: null, problems: [] }}
					templateId={'template' as Id<'templates'>}
					publisherId={publisherId}
					onGoTo={() => {}}
					onShowStatic={() => {}}
				/>
			</div>
		</FakeConvex>
	);
}

const running = () => ({
	_id: 'campaign',
	status: 'publishing',
	audience: 18_400,
	delivered: 3672,
	test: { share: 20, hours: 4, endsAt: now + 2.2 * hour },
	revisionNumber: 2,
	draftChanged: false,
	startedAt: now - 1.8 * hour
});

function Report({
	opened,
	...test
}: { opened: (number | null)[] } & Partial<Omit<SubjectTestReport, 'subjects'>>) {
	const done = test.state === 'chosen';
	return (
		<FakeConvex
			answers={{
				'analytics:report': {
					title: titles[test.chosen ?? 0],
					sentAt: now - 5 * hour,
					totals: {
						delivered: done ? 18_400 : 3672,
						opened: done ? 7912 : (opened[0] ?? 0) + (opened[1] ?? 0),
						expanded: 640,
						favorited: 212,
						unfollowed: 14
					},
					usual: {
						delivered: 54_100,
						opened: 21_300,
						expanded: 1900,
						favorited: 560,
						unfollowed: 60
					},
					test: {
						campaignId: 'campaign',
						subjects: titles.map((title, i) => ({
							title,
							delivered: [1829, 1843][i],
							opened: opened[i]
						})),
						rest: 14_728,
						hours: 4,
						state: 'waiting',
						...test
					}
				}
			}}
		>
			<ReportFor promotionId="promotion" />
		</FakeConvex>
	);
}

const meta = {
	title: 'Studio/SubjectTest',
	parameters: { nextjs: { appDirectory: true } }
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Open it, then Test a second subject; Continue leads through when and confirm. */
export const Publishing: Story = { render: () => <Panel /> };
/** Just enough followers: only half of them will do. */
export const PublishingToFew: Story = { render: () => <Panel followers={420} /> };
export const TooFewToTest: Story = { render: () => <Panel followers={120} /> };
/** Send it by topic and it reaches 300, too few to test on 20% of. */
export const TooFewByTopic: Story = {
	render: () => (
		<Panel topics={[{ _id: 'dining', name: 'Dining', says: 'Tables and chairs', count: 200 }]} />
	)
};
export const Status: Story = { render: () => <Panel latest={running()} /> };

const chosenAt = now - hour;
export const Testing: Story = {
	render: () => <Report opened={[412, 489]} endsAt={now + 2.2 * hour} />
};
export const FirstMinutes: Story = {
	render: () => <Report opened={[null, 11]} endsAt={now + 3.9 * hour} />
};
export const Paused: Story = { render: () => <Report opened={[412, 489]} state="paused" /> };
export const Winner: Story = {
	render: () => (
		<Report opened={[695, 811]} state="chosen" chosen={1} how="opened" chosenAt={chosenAt} />
	)
};
export const TooClose: Story = {
	render: () => (
		<Report opened={[702, 718]} state="chosen" chosen={0} how="close" chosenAt={chosenAt} />
	)
};
export const EndedEarly: Story = {
	render: () => (
		<Report opened={[210, 251]} state="chosen" chosen={1} how="picked" chosenAt={chosenAt} />
	)
};

/** An ordinary send an admin refused: Publish again starts the panel over. */
export const PublishAgain: Story = {
	render: () => (
		<Panel
			latest={{
				_id: 'campaign',
				status: 'rejected',
				audience: 18_400,
				delivered: 0,
				revisionNumber: 1,
				draftChanged: false,
				startedAt: now,
				rejectedReason: 'Spam or misleading'
			}}
		/>
	)
};
