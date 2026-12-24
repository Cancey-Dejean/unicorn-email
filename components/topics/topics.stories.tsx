import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { FakeConvex } from '@/.storybook/fake-convex';
import { FollowDialog } from '@/components/inbox/follow-dialog';
import { SubscriptionsList } from '@/components/publishers/subscriptions-list';
import { PublishPanel } from '@/components/studio/publish-panel';
import { TopicsEditor } from '@/components/studio/topics/topics-editor';
import type { TemplateEditor } from '@/components/studio/use-template-editor';
import { WhoStep } from '@/components/studio/who-step';
import type { Id } from '@/convex/_generated/dataModel';
import type { TopicId } from './topic-rows';

// Topics (issue 79, design 33 option 1) on each screen that has them.

const topic = (id: string, name: string, says: string, count: number | null) => ({
	_id: id as TopicId,
	name,
	says,
	count
});
const counted = [
	topic('dining', 'Dining', 'Tables, chairs and benches', 5200),
	topic('bedroom', 'Bedroom', 'Beds, nightstands and wardrobes', 3900),
	topic('storage', 'Storage', 'Shelves, sideboards and hooks', 2600),
	topic('sales', 'Sales and seconds', 'Offers, and pieces with small marks', 6400),
	topic('workshops', 'Workshops', 'Open days and classes in our workshop', null)
];
const topics = counted.map(({ count: _count, ...rest }) => rest);
const brand = (id: string, name: string, cadence: string) => ({
	_id: id as Id<'publishers'>,
	name,
	slug: id,
	category: 'Home',
	description: '',
	cadence
});
const alderOak = brand('alder-oak', 'Alder & Oak', 'Every two weeks');
const row = {
	following: true,
	lastReceivedAt: Date.parse('2026-12-20T09:00:00'),
	muted: false,
	topics,
	chosen: [topics[0]._id, topics[3]._id]
};
const answers = {
	'topics:ofBrand': topics,
	'subscriptions:overview': [
		{ ...row, publisher: alderOak },
		{ ...row, publisher: brand('birch', 'Birch Lane', 'Weekly'), chosen: undefined, muted: true },
		{ ...row, publisher: brand('kiln', 'Kiln Ceramics', 'Monthly'), chosen: [] },
		{
			...row,
			publisher: brand('north', 'Northwind Coffee', 'Weekly'),
			topics: [],
			chosen: undefined
		}
	],
	'topics:list': { followers: 18_400, chose: 11_100, topics: counted },
	'topics:audience': { total: 15_900, everything: 7300 },
	'assets:list': [],
	'campaigns:forDraft': {
		publisher: 'Alder & Oak',
		followers: 18_400,
		subject: 'The autumn table',
		preheader: '',
		visibility: 'subscribers',
		promotionId: 'promotion',
		latest: null
	},
	'notifications:settings': { digest: false, frequency: 'daily', browser: false }
};

const meta = {
	title: 'Topics',
	decorators: [
		(Story) => (
			<FakeConvex answers={answers}>
				<Story />
			</FakeConvex>
		)
	]
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Following: Story = {
	render: () => (
		<FollowDialog
			confirming={{ publisher: alderOak, action: 'follow' }}
			source="brands"
			onClose={() => {}}
		/>
	)
};

export const Subscriptions: Story = { render: () => <SubscriptionsList /> };

const done = async () => null;
const actions = { onAdd: done, onEdit: done, onRemove: done };

export const StudioPage: Story = {
	render: () => (
		<TopicsEditor info={{ followers: 18_400, chose: 11_100, topics: counted }} {...actions} />
	)
};

export const StudioPageEmpty: Story = {
	render: () => <TopicsEditor info={{ followers: 18_400, chose: null, topics: [] }} {...actions} />
};

const editor = {
	draft: { html: '<h1>Autumn</h1>', css: 'h1{color:#432}' },
	version: 1,
	status: { kind: 'saved' }
} as unknown as TemplateEditor;

/** The whole Publish panel: open it, and Continue leads through who, when and confirm. */
export const PublishPanelSteps: Story = {
	render: () => (
		<div className="flex justify-end p-4">
			<PublishPanel
				editor={editor}
				tailwind={{ css: '', compiled: null, problems: [] }}
				templateId={'template' as Id<'templates'>}
				publisherId={alderOak._id}
				onGoTo={() => {}}
				onShowStatic={() => {}}
			/>
		</div>
	)
};

function Who({ total }: { total: number | null }) {
	const [byTopic, setByTopic] = useState(true);
	const [about, setAbout] = useState([topics[0]._id, topics[3]._id]);
	return (
		<div className="grid w-96 max-w-full gap-4 border p-4">
			<WhoStep
				topics={counted}
				followers={18_400}
				byTopic={byTopic}
				onByTopic={setByTopic}
				about={about}
				onAbout={setAbout}
				reach={{ total, everything: total === null ? null : 7300 }}
				onContinue={() => {}}
			/>
		</div>
	);
}

export const Publishing: Story = { render: () => <Who total={15_900} /> };
export const PublishingToTooFew: Story = { render: () => <Who total={null} /> };
