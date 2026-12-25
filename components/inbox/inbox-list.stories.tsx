import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { SidebarProvider } from '@/components/ui/sidebar';
import { FakeConvex } from '../../.storybook/fake-convex';
import { ImmersiveReader } from './immersive-reader';
import { InboxList } from './inbox-list';
import { ReadingPane } from './reading-pane';

const row = (title: string, at: string, flags: { read?: boolean; deleted?: boolean } = {}) => ({
	_id: title,
	publisherId: 'publisher',
	publisherName: 'Alder & Oak',
	publisherVerified: true,
	title,
	preheader: 'Made to order in our Portland workshop',
	receivedAt: Date.parse(at),
	read: true,
	favorite: false,
	archived: false,
	deleted: false,
	test: false,
	labelIds: [],
	...flags
});

const page = (rows: ReturnType<typeof row>[]) => ({
	page: rows,
	isDone: true,
	continueCursor: ''
});
const inbox = [
	row('The autumn table collection', '2026-10-10T09:00:00', { read: false }),
	row('Care guide', '2026-10-08T09:00:00')
];
const deleted = [
	row('Linen, back in stock', '2026-10-07T09:00:00', { deleted: true, read: false }),
	row('Winter workshop', '2026-10-06T09:00:00', { deleted: true })
];

const meta = {
	title: 'Inbox/InboxList',
	component: InboxList,
	parameters: { nextjs: { appDirectory: true } },
	decorators: [
		(Story, { parameters }) => (
			<FakeConvex
				signedIn
				answers={{
					'inbox:counts': { inbox: 2, unread: 1, favorites: 0, archive: 0, deleted: 2 },
					'inbox:list': page(parameters.rows ?? inbox),
					'inbox:get': {
						delivery: (parameters.rows ?? inbox)[0],
						revisionNumber: 1,
						publishedAt: 0,
						reported: false,
						html: '<h1>Hello</h1>',
						css: ''
					},
					'inbox:contentLink': null,
					'inbox:interactiveLink': null,
					'inbox:neighbors': { position: 1, total: 2, previousId: null, nextId: 'Care guide' },
					'subscriptions:following': [
						{ _id: 'publisher', name: 'Alder & Oak', slug: 'alder-oak', muted: false }
					],
					'labels:list': [],
					'views:list': []
				}}
			>
				<SidebarProvider>
					<div className="flex h-svh w-full flex-col">
						<Story />
					</div>
				</SidebarProvider>
			</FakeConvex>
		)
	]
} satisfies Meta<typeof InboxList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The Deleted folder is the one open. */
const inDeleted = {
	nextjs: { appDirectory: true, navigation: { pathname: '/inbox', query: { folder: 'deleted' } } }
};

export const Inbox: Story = {};
export const Deleted: Story = { parameters: { ...inDeleted, rows: deleted } };
export const NothingDeleted: Story = { parameters: { ...inDeleted, rows: [] } };
export const Pane: Story = { render: () => <ReadingPane /> };
export const PaneDeleted: Story = {
	parameters: { ...inDeleted, rows: deleted },
	render: () => <ReadingPane />
};
export const FullScreen: Story = { render: () => <ImmersiveReader /> };
export const FullScreenDeleted: Story = {
	parameters: { ...inDeleted, rows: deleted },
	render: () => <ImmersiveReader />
};
